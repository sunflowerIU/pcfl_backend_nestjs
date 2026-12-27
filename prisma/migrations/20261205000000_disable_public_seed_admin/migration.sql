-- Normalize default permissions for legacy accounts, then disable the seeded
-- superadmin if its public credentials were never changed. Existing site data
-- keeps its foreign key to this user.
UPDATE users
SET permissions = CASE role::text
    WHEN 'superadmin' THEN '{"can_manage_users": true, "can_manage_products": true, "can_manage_gallery": true, "can_manage_content": true}'::jsonb
    WHEN 'admin' THEN '{"can_manage_users": true, "can_manage_products": true, "can_manage_gallery": true, "can_manage_content": true}'::jsonb
    WHEN 'editor' THEN '{"can_manage_users": false, "can_manage_products": true, "can_manage_gallery": true, "can_manage_content": true}'::jsonb
    ELSE permissions
END,
updated_at = NOW()
WHERE permissions = '{}'::jsonb
  AND role IN ('superadmin', 'admin', 'editor');

UPDATE users
SET is_active = false, updated_at = NOW()
WHERE email = 'admin@pcfi.com.np'
  AND password_hash = '$2b$12$vUfBlu8aPqY/7e0IRPjcWudZrKURu80VSZ3EabT4OFhFgSlTwUceO';
