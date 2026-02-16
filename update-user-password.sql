-- Update User Password
-- Run this in Supabase SQL Editor to change a user's password

-- Update Ryan's password
UPDATE users
SET password_hash = 'newpassword123'    -- Change this to the desired password
WHERE username = 'Ryan';

-- To update other users, use:
-- UPDATE users
-- SET password_hash = 'newpassword'
-- WHERE username = 'username_here';

-- To update full name as well:
-- UPDATE users
-- SET password_hash = 'newpassword', full_name = 'Full Name Here'
-- WHERE username = 'Ryan';
