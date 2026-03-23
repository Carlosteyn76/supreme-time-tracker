-- Create Admin User
-- Run this in Supabase SQL Editor to create your first admin user

INSERT INTO users (username, password_hash, full_name, role)
VALUES (
  'Carlo',                          -- Username (change if you want)
  '54@Klooft',                       -- Password (change this!)
  'Carlo Steyn',                  -- Full name (change to your name)
  'admin'                           -- Role (keep as admin)
);

-- IMPORTANT: This stores the password in plain text for simplicity
-- In production, you should hash passwords properly
-- For now, this will let you log in with:
--   Username: admin
--   Password: 54@Klooft

-- To create additional employee users, run:
-- INSERT INTO users (username, password_hash, full_name, role)
-- VALUES ('employee1', 'password123', 'Employee Name', 'employee');
