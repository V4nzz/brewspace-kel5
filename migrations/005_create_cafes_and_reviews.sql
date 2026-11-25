-- ==============================================================================
-- Migration: 005_create_cafes_and_reviews.sql
-- Description: Create cafes and reviews tables for BrewSpace CRUD & moderation
-- ==============================================================================

-- 1. Create cafes table (managed by Admin)
CREATE TABLE IF NOT EXISTS public.cafes (
    id VARCHAR(80) PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    area VARCHAR(80) NOT NULL,
    address VARCHAR(255) NOT NULL,
    open_until VARCHAR(40) NOT NULL DEFAULT '22:00 WIB',
    image VARCHAR(255) NOT NULL DEFAULT '/cafe.jpg',
    facilities TEXT[] NOT NULL DEFAULT '{}',
    featured BOOLEAN NOT NULL DEFAULT false,
    created_by BIGINT REFERENCES auth_app.users(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

-- 2. Create reviews table (created/owned by User, moderated by Admin)
CREATE TABLE IF NOT EXISTS public.reviews (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    cafe_id VARCHAR(80) NOT NULL REFERENCES public.cafes(id) ON DELETE CASCADE,
    user_id BIGINT NOT NULL REFERENCES auth_app.users(id) ON DELETE CASCADE,
    rating SMALLINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    text TEXT NOT NULL CHECK (char_length(text) BETWEEN 20 AND 1000),
    facilities TEXT[] NOT NULL DEFAULT '{}',
    status VARCHAR(20) NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'published', 'rejected')),
    rejection_reason VARCHAR(500),
    moderated_by BIGINT REFERENCES auth_app.users(id) ON DELETE SET NULL,
    moderated_at TIMESTAMP WITHOUT TIME ZONE,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

-- 3. Indexes for common queries
CREATE INDEX IF NOT EXISTS idx_reviews_cafe_id ON public.reviews(cafe_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON public.reviews(user_id);
CREATE INDEX IF NOT EXISTS idx_reviews_status ON public.reviews(status);

-- 4. Seed initial cafes matching frontend catalog
INSERT INTO public.cafes (id, name, area, address, open_until, image, facilities, featured)
VALUES
    (
        'kedai-sela',
        'Kedai Sela',
        'Sukarame',
        'Jl. Ryacudu No. 44, Sukarame, Bandar Lampung',
        '22:00 WIB',
        '/cafe.jpg',
        ARRAY['Ada Wi-Fi', 'Banyak stopkontak', 'Area santai luas'],
        true
    ),
    (
        'ruang-seduh',
        'Ruang Seduh',
        'Way Halim',
        'Jl. Kimeja No. 12, Way Halim, Bandar Lampung',
        '23:00 WIB',
        '/cafe.jpg',
        ARRAY['Manual brew', 'Area tenang', 'Ada Wi-Fi'],
        false
    )
ON CONFLICT (id) DO NOTHING;
