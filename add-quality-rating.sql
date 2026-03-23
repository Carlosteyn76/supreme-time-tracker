-- Add Quality Rating System to Tasks Table
-- Run this in Supabase SQL Editor

-- Add quality rating columns to tasks table
ALTER TABLE tasks
ADD COLUMN quality_rating TEXT CHECK (quality_rating IN ('excellent', 'acceptable', 'non-conforming')),
ADD COLUMN rating_comment TEXT,
ADD COLUMN rated_by UUID REFERENCES users(id),
ADD COLUMN rated_at TIMESTAMP WITH TIME ZONE;

-- Add index for better query performance on ratings
CREATE INDEX idx_tasks_quality_rating ON tasks(quality_rating);
CREATE INDEX idx_tasks_rated_by ON tasks(rated_by);

-- Verify the columns were added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'tasks' 
  AND column_name IN ('quality_rating', 'rating_comment', 'rated_by', 'rated_at')
ORDER BY column_name;

-- View sample tasks with their ratings
SELECT 
  id, 
  description, 
  category, 
  status, 
  quality_rating,
  rating_comment,
  rated_by,
  rated_at,
  user_id
FROM tasks
ORDER BY created_at DESC
LIMIT 10;
