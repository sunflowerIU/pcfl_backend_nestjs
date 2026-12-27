-- Store the separate corporate and registered office contacts in the existing
-- contact_info JSONB metadata document. Preserve values already configured.
UPDATE content_blocks
SET metadata = metadata || jsonb_build_object(
    'phone_cor', COALESCE(NULLIF(metadata->>'phone_cor', ''), '+977-9714503903 / +977-9714503906 / 01 5930425'),
    'phone_pro', COALESCE(NULLIF(metadata->>'phone_pro', ''), '+977-9855089486'),
    'address_cor', COALESCE(NULLIF(metadata->>'address_cor', ''), 'Chapali, Budhanilkantha-03, Kathmandu'),
    'address_pro', COALESCE(NULLIF(metadata->>'address_pro', ''), 'Sarlahi, Madhesh, Nepal'),
    'phone', COALESCE(NULLIF(metadata->>'phone_cor', ''), '+977-9714503903 / +977-9714503906 / 01 5930425'),
    'address', COALESCE(NULLIF(metadata->>'address_cor', ''), 'Chapali, Budhanilkantha-03, Kathmandu')
),
translations = jsonb_set(
    COALESCE(translations, '{}'::jsonb),
    '{ne}',
    COALESCE(translations->'ne', '{}'::jsonb) || jsonb_build_object(
        'metadata',
        COALESCE(translations #> '{ne,metadata}', '{}'::jsonb) || jsonb_build_object(
            'address', COALESCE(
                NULLIF(translations #>> '{ne,metadata,address}', ''),
                'चापाली, बुढानीलकण्ठ-०३, काठमाडौं'
            ),
            'address_cor', COALESCE(
                NULLIF(translations #>> '{ne,metadata,address_cor}', ''),
                'चापाली, बुढानीलकण्ठ-०३, काठमाडौं'
            ),
            'address_pro', COALESCE(
                NULLIF(translations #>> '{ne,metadata,address_pro}', ''),
                'सर्लाही, मधेश, नेपाल'
            )
        )
    ),
    true
),
updated_at = NOW()
WHERE key = 'contact_info';
