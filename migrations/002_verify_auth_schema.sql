-- ==============================================================================
-- Verification Query: 002_verify_auth_schema.sql
-- Description: Inspect created tables, columns, data types, and constraints
-- Run in Supabase SQL Editor after executing migration 001
-- ==============================================================================

-- 1. Check table existence in auth_app schema
SELECT 
    table_schema, 
    table_name 
FROM 
    information_schema.tables 
WHERE 
    table_schema = 'auth_app' 
    AND table_name IN ('users', 'sessions')
ORDER BY 
    table_name;

-- 2. Check columns and types for both tables
SELECT 
    table_name, 
    column_name, 
    data_type, 
    character_maximum_length, 
    is_nullable, 
    column_default
FROM 
    information_schema.columns 
WHERE 
    table_schema = 'auth_app' 
    AND table_name IN ('users', 'sessions')
ORDER BY 
    table_name, 
    ordinal_position;

-- 3. Check primary keys, unique constraints, foreign keys, and check constraints
SELECT 
    tc.table_name, 
    tc.constraint_name, 
    tc.constraint_type, 
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    rc.delete_rule
FROM 
    information_schema.table_constraints AS tc
JOIN 
    information_schema.key_column_usage AS kcu 
    ON tc.constraint_name = kcu.constraint_name 
    AND tc.table_schema = kcu.table_schema
LEFT JOIN 
    information_schema.referential_constraints AS rc 
    ON tc.constraint_name = rc.constraint_name
LEFT JOIN 
    information_schema.constraint_column_usage AS ccu 
    ON rc.unique_constraint_name = ccu.constraint_name
WHERE 
    tc.table_schema = 'auth_app'
    AND tc.table_name IN ('users', 'sessions')
ORDER BY 
    tc.table_name, 
    tc.constraint_type, 
    tc.constraint_name;

