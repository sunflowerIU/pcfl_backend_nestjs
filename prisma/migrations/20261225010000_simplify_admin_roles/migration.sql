BEGIN;

-- Legacy editor/viewer accounts need an explicit review before receiving admin access.
UPDATE users
SET role = 'admin', is_active = false, updated_at = NOW()
WHERE role IN ('editor', 'viewer');

ALTER TABLE users ALTER COLUMN role DROP DEFAULT;
ALTER TYPE user_role RENAME TO user_role_legacy;
CREATE TYPE user_role AS ENUM ('superadmin', 'admin');
ALTER TABLE users ALTER COLUMN role TYPE user_role USING role::text::user_role;
ALTER TABLE users ALTER COLUMN role SET DEFAULT 'admin';
DROP TYPE user_role_legacy;

ALTER TABLE users DROP COLUMN permissions;

COMMIT;
