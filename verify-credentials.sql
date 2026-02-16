-- Verify User Credentials
-- Run this in Supabase SQL Editor to see all users and their passwords

SELECT 
  username, 
  password_hash as password, 
  full_name, 
  role 
FROM users
ORDER BY role DESC, username;
