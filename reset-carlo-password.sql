-- Reset Carlo's password to a simple one for testing
UPDATE users
SET password_hash = 'admin123'
WHERE username = 'Carlo';

-- Verify the update
SELECT username, password_hash as password, full_name, role 
FROM users 
WHERE username = 'Carlo';
