-- Create Second Admin User
-- Run this in Supabase SQL Editor

INSERT INTO users (username, password_hash, full_name, role)
VALUES (
  'Deborah',             -- Username
  'Perigord1000',        -- Password
  'Deborah',             -- Full name
  'admin'                -- Role
);

-- Verify the user was created
SELECT username, password_hash as password, full_name, role 
FROM users 
WHERE role = 'admin'
ORDER BY username;
