-- ==============================================================================
-- Migration: 001_create_auth_schema_and_tables.sql
-- Description: Create auth_app schema and tables (users, sessions) based on ERD
-- Note: Stored in schema 'auth_app' to prevent automatic exposure via PostgREST/Supabase Data API
-- ==============================================================================

-- 1. Create custom schema for internal authentication tables
CREATE SCHEMA IF NOT EXISTS auth_app;

-- 2. Create users table
CREATE TABLE IF NOT EXISTS auth_app.users (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role VARCHAR(10) NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

-- 3. Create sessions table
CREATE TABLE IF NOT EXISTS auth_app.sessions (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES auth_app.users(id) ON DELETE CASCADE,
    token_hash VARCHAR(64) NOT NULL UNIQUE,
    ip_address VARCHAR(45),
    user_agent TEXT,
    expires_at TIMESTAMP WITHOUT TIME ZONE NOT NULL,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

-- 4. Create index on foreign key for optimal lookup
CREATE INDEX IF NOT EXISTS idx_sessions_user_id ON auth_app.sessions(user_id);

