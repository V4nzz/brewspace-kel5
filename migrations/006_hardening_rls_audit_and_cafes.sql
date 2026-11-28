-- ==============================================================================
-- Migration: 006_hardening_rls_audit_and_cafes.sql
-- Description:
--   1. Enforce Row Level Security (RLS) & revoke public/anon grants on cafes, reviews, audit_logs
--   2. Expand auth_app.audit_logs for LOGOUT, REGISTER, and CRUD/moderation events
--   3. Add cafe detail columns to public.cafes and backfill seed metadata
--   4. Deduplicate test reviews and enforce 1 review per user per cafe (uq_reviews_cafe_user)
--   5. Add index on auth_app.sessions(expires_at) for expired-session cleanup
-- ==============================================================================

BEGIN;

-- 1. Enforce RLS and revoke direct Supabase PostgREST privileges (anon/authenticated/PUBLIC)
ALTER TABLE public.cafes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE auth_app.audit_logs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.cafes FROM PUBLIC;
REVOKE ALL ON TABLE public.reviews FROM PUBLIC;

DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon') THEN
        REVOKE ALL ON TABLE public.cafes FROM anon;
        REVOKE ALL ON TABLE public.reviews FROM anon;
    END IF;
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
        REVOKE ALL ON TABLE public.cafes FROM authenticated;
        REVOKE ALL ON TABLE public.reviews FROM authenticated;
    END IF;
END $$;

-- 2. Expand auth_app.audit_logs columns & action CHECK constraint
ALTER TABLE auth_app.audit_logs
    ADD COLUMN IF NOT EXISTS target_type VARCHAR(30),
    ADD COLUMN IF NOT EXISTS target_id VARCHAR(80),
    ADD COLUMN IF NOT EXISTS metadata JSONB;

DO $$
DECLARE
    con_name TEXT;
BEGIN
    FOR con_name IN
        SELECT con.conname
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
        WHERE nsp.nspname = 'auth_app'
          AND rel.relname = 'audit_logs'
          AND con.contype = 'c'
          AND pg_get_constraintdef(con.oid) LIKE '%action%'
    LOOP
        EXECUTE format('ALTER TABLE auth_app.audit_logs DROP CONSTRAINT %I;', con_name);
    END LOOP;
END $$;

ALTER TABLE auth_app.audit_logs
    ADD CONSTRAINT audit_logs_action_check CHECK (
        action IN (
            'LOGIN_SUCCESS',
            'LOGIN_FAILED',
            'LOGOUT',
            'REGISTER',
            'REVIEW_CREATE',
            'REVIEW_UPDATE',
            'REVIEW_DELETE',
            'REVIEW_MODERATE',
            'CAFE_CREATE',
            'CAFE_UPDATE',
            'CAFE_DELETE'
        )
    );

CREATE INDEX IF NOT EXISTS idx_audit_logs_target
    ON auth_app.audit_logs(target_type, target_id);

-- 3. Add cafe detail columns to public.cafes
ALTER TABLE public.cafes
    ADD COLUMN IF NOT EXISTS area_badge VARCHAR(80) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS subtitle VARCHAR(160) NOT NULL DEFAULT '',
    ADD COLUMN IF NOT EXISTS hours VARCHAR(80) NOT NULL DEFAULT 'Setiap Hari (08:00 – 22:00 WIB)',
    ADD COLUMN IF NOT EXISTS price_range VARCHAR(80) NOT NULL DEFAULT 'Rp18.000 – Rp40.000 / porsi',
    ADD COLUMN IF NOT EXISTS crowd_status VARCHAR(60) NOT NULL DEFAULT 'Cukup Ramai',
    ADD COLUMN IF NOT EXISTS editorial_quote_text TEXT,
    ADD COLUMN IF NOT EXISTS editorial_quote_author VARCHAR(120),
    ADD COLUMN IF NOT EXISTS highlight_facility VARCHAR(80),
    ADD COLUMN IF NOT EXISTS maps_query VARCHAR(160);

-- Backfill detail metadata for seeded cafes only when empty
UPDATE public.cafes
SET
    area_badge = COALESCE(NULLIF(area_badge, ''), 'Sukarame • Est. 2021'),
    subtitle = COALESCE(NULLIF(subtitle, ''), 'Sukarame, Bandar Lampung • Kedai Kopi & Ruang Kerja Santai'),
    hours = 'Setiap Hari (08:00 – 22:00 WIB)',
    price_range = 'Rp18.000 – Rp35.000 / porsi',
    crowd_status = 'Sangat Ramai',
    editorial_quote_text = COALESCE(
        editorial_quote_text,
        'Tempat pelarian terbaik waktu deadline numpuk. Kopi susu pandannya pas, ga bikin deg-degan.'
    ),
    editorial_quote_author = COALESCE(editorial_quote_author, 'ARIS KURNIAWAN (@ariskurnia)'),
    highlight_facility = COALESCE(highlight_facility, 'Banyak stopkontak'),
    maps_query = COALESCE(maps_query, 'Kedai+Sela+Sukarame+Bandar+Lampung')
WHERE id = 'kedai-sela' AND subtitle = '';

UPDATE public.cafes
SET
    area_badge = COALESCE(NULLIF(area_badge, ''), 'Way Halim • Est. 2022'),
    subtitle = COALESCE(NULLIF(subtitle, ''), 'Way Halim, Bandar Lampung • Slow Bar & Manual Brew'),
    hours = 'Setiap Hari (09:00 – 23:00 WIB)',
    price_range = 'Rp20.000 – Rp40.000 / porsi',
    crowd_status = 'Cukup Ramai',
    editorial_quote_text = COALESCE(
        editorial_quote_text,
        'Slow bar yang bikin betah ngobrol soal profil roasting bareng barista tanpa terburu-buru.'
    ),
    editorial_quote_author = COALESCE(editorial_quote_author, 'REDAKSI BREWSPACE'),
    highlight_facility = COALESCE(highlight_facility, 'Area tenang'),
    maps_query = COALESCE(maps_query, 'Ruang+Seduh+Way+Halim+Bandar+Lampung')
WHERE id = 'ruang-seduh' AND subtitle = '';

-- 4. Deduplicate existing (cafe_id, user_id) rows (preserve published > pending > rejected, newest first)
DELETE FROM public.reviews r
USING (
    SELECT
        id,
        ROW_NUMBER() OVER (
            PARTITION BY cafe_id, user_id
            ORDER BY
                CASE status WHEN 'published' THEN 0 WHEN 'pending' THEN 1 ELSE 2 END,
                updated_at DESC,
                id DESC
        ) AS rn
    FROM public.reviews
) ranked
WHERE r.id = ranked.id
  AND ranked.rn > 1;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint con
        JOIN pg_class rel ON rel.oid = con.conrelid
        JOIN pg_namespace nsp ON nsp.oid = rel.relnamespace
        WHERE nsp.nspname = 'public'
          AND rel.relname = 'reviews'
          AND con.conname = 'uq_reviews_cafe_user'
    ) THEN
        ALTER TABLE public.reviews
            ADD CONSTRAINT uq_reviews_cafe_user UNIQUE (cafe_id, user_id);
    END IF;
END $$;

-- 5. Add index on sessions.expires_at for efficient cleanup
CREATE INDEX IF NOT EXISTS idx_sessions_expires_at
    ON auth_app.sessions(expires_at);

COMMIT;
