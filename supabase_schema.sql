-- 
-- SUPABASE POSTGRESQL DATABASE SCHEMA
-- Task Management System (GitHub Kanban & Google Calendar style)
-- Custom auth (no Supabase Auth) — uses anon key for all browser requests.
-- RLS policies allow the 'anon' role for all tables.
-- 

-- Create custom types for task status and priority
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'review', 'done');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high');
CREATE TYPE user_role AS ENUM ('admin', 'member');

-- Create Profiles Table (custom user table, NOT linked to Supabase auth.users)
CREATE TABLE public.profiles (
    id UUID PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    role user_role NOT NULL DEFAULT 'member',
    password_hash TEXT NOT NULL DEFAULT '',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Create Tasks Table
CREATE TABLE public.tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    status task_status NOT NULL DEFAULT 'todo',
    priority task_priority NOT NULL DEFAULT 'medium',
    due_date DATE,
    is_private BOOLEAN NOT NULL DEFAULT FALSE,
    created_by UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
    assigned_to UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

-- Enable Row Level Security (RLS) for data security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;

-- ────────────────────────────────────────────────────────────────
-- PROFILES RLS POLICIES
-- This app uses custom auth (no Supabase Auth), so auth.uid() = null.
-- We allow the 'anon' role to perform all necessary operations.
-- Application-layer logic enforces role-based access.
-- ────────────────────────────────────────────────────────────────

-- Allow anyone (anon) to read all profiles (needed for login lookup & user list)
CREATE POLICY "Allow anon to read profiles"
ON public.profiles
FOR SELECT
TO anon
USING (true);

-- Allow anyone (anon) to insert a new profile (needed for first admin registration)
CREATE POLICY "Allow anon to insert profiles"
ON public.profiles
FOR INSERT
TO anon
WITH CHECK (true);

-- Allow anyone (anon) to update profiles (admin name change, etc.)
CREATE POLICY "Allow anon to update profiles"
ON public.profiles
FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);

-- Allow anyone (anon) to delete profiles (admin user management)
CREATE POLICY "Allow anon to delete profiles"
ON public.profiles
FOR DELETE
TO anon
USING (true);

-- ────────────────────────────────────────────────────────────────
-- TASKS RLS POLICIES
-- ────────────────────────────────────────────────────────────────

-- Allow anon to read all tasks
CREATE POLICY "Allow anon to read tasks"
ON public.tasks
FOR SELECT
TO anon
USING (true);

-- Allow anon to insert tasks
CREATE POLICY "Allow anon to insert tasks"
ON public.tasks
FOR INSERT
TO anon
WITH CHECK (true);

-- Allow anon to update tasks
CREATE POLICY "Allow anon to update tasks"
ON public.tasks
FOR UPDATE
TO anon
USING (true)
WITH CHECK (true);

-- Allow anon to delete tasks
CREATE POLICY "Allow anon to delete tasks"
ON public.tasks
FOR DELETE
TO anon
USING (true);

-- Automatically update updated_at timestamp on edit
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_tasks_updated_at
BEFORE UPDATE ON public.tasks
FOR EACH ROW
EXECUTE PROCEDURE update_updated_at_column();

-- ────────────────────────────────────────────────────────────────
-- Security Audit Logs Table
-- ────────────────────────────────────────────────────────────────
CREATE TABLE public.security_audit_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    user_id TEXT NOT NULL,
    user_email TEXT NOT NULL,
    action TEXT NOT NULL,
    resource TEXT NOT NULL,
    status TEXT NOT NULL CHECK (status IN ('allowed', 'denied')),
    details TEXT NOT NULL DEFAULT ''
);

-- Enable RLS
ALTER TABLE public.security_audit_logs ENABLE ROW LEVEL SECURITY;

-- Allow anon to INSERT audit logs (pre-auth registration events)
CREATE POLICY "Allow anon to insert audit logs"
ON public.security_audit_logs
FOR INSERT
TO anon
WITH CHECK (true);

-- Allow anon to read audit logs
CREATE POLICY "Allow anon to read audit logs"
ON public.security_audit_logs
FOR SELECT
TO anon
USING (true);
