-- ─────────────────────────────────────────────────────────────────────────────
-- MIGRATION: Add user_status to profiles
-- Run this once in your Supabase SQL Editor.
-- Existing users will default to 'active' (no disruption).
-- Self-registered users will be created with 'pending' by the app.
-- ─────────────────────────────────────────────────────────────────────────────

-- 1. Create the new enum type
CREATE TYPE user_status AS ENUM ('pending', 'active', 'suspended');

-- 2. Add status column — default 'active' so existing rows stay active
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS status user_status NOT NULL DEFAULT 'active';
