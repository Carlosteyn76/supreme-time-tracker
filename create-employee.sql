-- Create Employee Users
-- Run this in Supabase SQL Editor to add employee accounts
-- Copy and modify this template for each employee you want to add

-- Employee 1
INSERT INTO users (username, password_hash, full_name, role)
VALUES (
  'ryan',                           -- Username (change this - must be unique!)
  'ryan123',                        -- Password (change this!)
  'Ryan Pike',                      -- Full name (change this)
  'employee'                        -- Role (keep as employee)
);

-- Employee 2 (uncomment and modify to add more employees)
-- INSERT INTO users (username, password_hash, full_name, role)
-- VALUES (
--   'employee2',
--   'password123',
--   'Another Employee',
--   'employee'
-- );

-- Employee 3 (uncomment and modify to add more employees)
-- INSERT INTO users (username, password_hash, full_name, role)
-- VALUES (
--   'employee3',
--   'password123',
--   'Third Employee',
--   'employee'
-- );

-- After running this, employees can log in with:
-- Username: employee1 (or whatever you set)
-- Password: password123 (or whatever you set)
