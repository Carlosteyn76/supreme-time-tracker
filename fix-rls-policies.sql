-- Fix RLS Policies for Custom Authentication
-- Run this in Supabase SQL Editor to allow login to work

-- Drop the existing restrictive policy on users table
DROP POLICY IF EXISTS "Users can view own data or admin can view all" ON users;

-- Create a new policy that allows reading users table for authentication
-- This allows the login process to query the users table
CREATE POLICY "Allow read access for authentication"
ON users FOR SELECT
USING (true);

-- Keep the other policies as they were, but we'll need to update them later
-- For now, this will allow login to work
