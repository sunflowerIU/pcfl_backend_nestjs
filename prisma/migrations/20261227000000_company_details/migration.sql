CREATE TABLE "company_details" (
    "id" INTEGER NOT NULL DEFAULT 1,
    "office_location" TEXT NOT NULL DEFAULT '',
    "primary_email" VARCHAR(255) NOT NULL DEFAULT '',
    "secondary_emails" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "contact_numbers" TEXT[] NOT NULL DEFAULT ARRAY[]::TEXT[],
    "social_links" JSONB NOT NULL DEFAULT '{}'::jsonb,
    "updated_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "company_details_pkey" PRIMARY KEY ("id"),
    CONSTRAINT "company_details_singleton" CHECK ("id" = 1)
);

-- Carry existing contact information into the new settings record.
INSERT INTO "company_details" (
    "id", "office_location", "primary_email", "contact_numbers", "social_links"
)
SELECT
    1,
    COALESCE(NULLIF(metadata->>'address_cor', ''), metadata->>'address', ''),
    COALESCE(metadata->>'email', ''),
    ARRAY(
        SELECT DISTINCT btrim(number)
        FROM regexp_split_to_table(
            concat_ws(' / ', NULLIF(metadata->>'phone_cor', ''), NULLIF(metadata->>'phone_pro', '')),
            '\s+/\s+'
        ) AS number
        WHERE btrim(number) <> ''
    ),
    CASE WHEN jsonb_typeof(metadata->'social') = 'object' THEN metadata->'social' ELSE '{}'::jsonb END
FROM content_blocks
WHERE key = 'contact_info'
LIMIT 1;



