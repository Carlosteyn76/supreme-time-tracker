-- Fix All RLS Policies for Custom Authentication
-- Run this in Supabase SQL Editor to allow all app features to work

-- Drop all existing restrictive policies
DROP POLICY IF EXISTS "Users can insert own tasks" ON tasks;
DROP POLICY IF EXISTS "Users can update own tasks" ON tasks;
DROP POLICY IF EXISTS "Users can view own tasks or admin can view all" ON tasks;

DROP POLICY IF EXISTS "Users can insert time entries for their tasks" ON time_entries;
DROP POLICY IF EXISTS "Users can update time entries for their tasks" ON time_entries;
DROP POLICY IF EXISTS "Users can view time entries for their tasks" ON time_entries;

DROP POLICY IF EXISTS "Users can insert own sessions" ON work_sessions;
DROP POLICY IF EXISTS "Users can update own sessions" ON work_sessions;
DROP POLICY IF EXISTS "Users can view own sessions or admin can view all" ON work_sessions;

-- Create new permissive policies for custom authentication
-- Since we're using custom auth (not Supabase auth.uid()), we need to allow operations

-- Tasks policies
CREATE POLICY "Allow all operations on tasks"
ON tasks FOR ALL
USING (true)
WITH CHECK (true);

-- Time entries policies
CREATE POLICY "Allow all operations on time_entries"
ON time_entries FOR ALL
USING (true)
WITH CHECK (true);

-- Work sessions policies
CREATE POLICY "Allow all operations on work_sessions"
ON work_sessions FOR ALL
USING (true)
WITH CHECK (true);

-- Note: This allows all operations for now since we're using custom authentication
-- The app logic handles authorization (employees see only their data, admins see all)
-- For production, you may want to implement more granular policies based on your auth system
