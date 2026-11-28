-- ==============================================================================
-- Verification Query: 007_verify_hardening_schema.sql
-- Description: Verify RLS status, revoked grants, audit_logs constraints,
--              new cafe detail columns, and uq_reviews_cafe_user constraint
-- Run after executing migration 006
-- ==============================================================================

-- 1. Check RLS enabled on auth_app and public tables
SELECT
    schemaname,
    tablename,
    rowsecurity
FROM pg_tables
WHERE schemaname IN ('auth_app', 'public')
  AND tablename IN ('users', 'sessions', 'audit_logs', 'cafes', 'reviews')
ORDER BY schemaname, tablename;

-- 2. Check no privileges remain for anon/authenticated/PUBLIC on cafes & reviews
SELECT
    table_schema,
    table_name,
    grantee,
    privilege_type
FROM information_schema.role_table_grants
WHERE table_schema = 'public'
  AND table_name IN ('cafes', 'reviews')
  AND grantee IN ('anon', 'authenticated', 'PUBLIC')
ORDER BY table_name, grantee, privilege_type;

-- 3. Check constraints on audit_logs and reviews
SELECT
    n.nspname AS schema_name,
    c.relname AS table_name,
    con.conname AS constraint_name,
    con.contype AS constraint_type,
    pg_get_constraintdef(con.oid) AS definition
FROM pg_constraint con
JOIN pg_class c ON c.oid = con.conrelid
JOIN pg_namespace n ON n.oid = c.relnamespace
WHERE (n.nspname = 'auth_app' AND c.relname = 'audit_logs')
   OR (n.nspname = 'public' AND c.relname = 'reviews' AND con.conname = 'uq_reviews_cafe_user')
ORDER BY schema_name, table_name, constraint_name;

-- 4. Check new columns on public.cafes
SELECT
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'cafes'
ORDER BY ordinal_position;
