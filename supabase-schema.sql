-- Supreme Time Tracker Database Schema
-- Run this in Supabase SQL Editor after project creation

-- Create users table
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('employee', 'admin')),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create tasks table
CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  category TEXT NOT NULL CHECK (category IN ('production', 'maintenance', 'break', 'education')),
  description TEXT NOT NULL,
  training_type TEXT,
  status TEXT NOT NULL CHECK (status IN ('active', 'paused', 'completed')),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create time_entries table
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  task_id UUID NOT NULL REFERENCES tasks(id) ON DELETE CASCADE,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ,
  duration_seconds INTEGER,
  entry_type TEXT NOT NULL CHECK (entry_type IN ('active', 'paused'))
);

-- Create work_sessions table
CREATE TABLE work_sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  start_of_day TIMESTAMPTZ NOT NULL,
  end_of_day TIMESTAMPTZ,
  date DATE NOT NULL,
  day_of_week TEXT NOT NULL
);

-- Enable Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_sessions ENABLE ROW LEVEL SECURITY;

-- RLS Policies for users table
CREATE POLICY "Users can view own data or admin can view all"
ON users FOR SELECT
USING (
  auth.uid() = id 
  OR 
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

-- RLS Policies for tasks table
CREATE POLICY "Users can view own tasks or admin can view all"
ON tasks FOR SELECT
USING (
  user_id = auth.uid()
  OR
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Users can insert own tasks"
ON tasks FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own tasks"
ON tasks FOR UPDATE
USING (user_id = auth.uid());

-- RLS Policies for time_entries table
CREATE POLICY "Users can view time entries for their tasks"
ON time_entries FOR SELECT
USING (
  EXISTS (
    SELECT 1 FROM tasks 
    WHERE tasks.id = time_entries.task_id 
    AND (tasks.user_id = auth.uid() OR EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin'))
  )
);

CREATE POLICY "Users can insert time entries for their tasks"
ON time_entries FOR INSERT
WITH CHECK (
  EXISTS (SELECT 1 FROM tasks WHERE tasks.id = time_entries.task_id AND tasks.user_id = auth.uid())
);

CREATE POLICY "Users can update time entries for their tasks"
ON time_entries FOR UPDATE
USING (
  EXISTS (SELECT 1 FROM tasks WHERE tasks.id = time_entries.task_id AND tasks.user_id = auth.uid())
);

-- RLS Policies for work_sessions table
CREATE POLICY "Users can view own sessions or admin can view all"
ON work_sessions FOR SELECT
USING (
  user_id = auth.uid()
  OR
  EXISTS (SELECT 1 FROM users WHERE id = auth.uid() AND role = 'admin')
);

CREATE POLICY "Users can insert own sessions"
ON work_sessions FOR INSERT
WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update own sessions"
ON work_sessions FOR UPDATE
USING (user_id = auth.uid());

-- Create indexes for better performance
CREATE INDEX idx_tasks_user_id ON tasks(user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_time_entries_task_id ON time_entries(task_id);
CREATE INDEX idx_work_sessions_user_id ON work_sessions(user_id);
CREATE INDEX idx_work_sessions_date ON work_sessions(date);
