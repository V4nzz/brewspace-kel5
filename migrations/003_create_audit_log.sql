-- ==============================================================================
-- Migration: 003_create_audit_logs.sql
-- Description: Create audit_logs table in auth_app schema for login auditing
-- Note: Stored in schema 'auth_app' to prevent automatic exposure via PostgREST/Supabase Data API
-- ==============================================================================

-- 1. Create audit_logs table
CREATE TABLE IF NOT EXISTS auth_app.audit_logs (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NULL REFERENCES auth_app.users(id) ON DELETE SET NULL,
    identifier VARCHAR(255) NOT NULL,
    action VARCHAR(30) NOT NULL CHECK (action IN ('LOGIN_SUCCESS', 'LOGIN_FAILED')),
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP WITHOUT TIME ZONE NOT NULL DEFAULT NOW()
);

-- 2. Create indexes for faster filtering by user, action, and timestamp
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON auth_app.audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON auth_app.audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON auth_app.audit_logs(created_at);