-- Preserve creator/editor UUIDs as audit values when a user is deleted.
ALTER TABLE "products" DROP CONSTRAINT IF EXISTS "products_created_by_fkey";
ALTER TABLE "gallery_items" DROP CONSTRAINT IF EXISTS "gallery_items_created_by_fkey";
ALTER TABLE "board_members" DROP CONSTRAINT IF EXISTS "board_members_created_by_fkey";
ALTER TABLE "team_members" DROP CONSTRAINT IF EXISTS "team_members_created_by_fkey";
ALTER TABLE "content_blocks" DROP CONSTRAINT IF EXISTS "content_blocks_updated_by_fkey";
