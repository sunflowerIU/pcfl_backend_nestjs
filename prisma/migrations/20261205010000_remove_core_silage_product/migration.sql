-- Remove the Core Silage product and its seeded gallery example.
DELETE FROM products
WHERE slug = 'corn-silage'
   OR LOWER(BTRIM(category)) = 'core silage';

DELETE FROM gallery_items
WHERE title = 'Corn Silage Process';

-- Keep the homepage copy aligned with the products that remain available.
ALTER TABLE hero_sections
    ALTER COLUMN description SET DEFAULT
    'We provide premium-quality bale silage and feed solutions for your livestock — fresh, nutritious, and sustainable.';

UPDATE hero_sections
SET description = REGEXP_REPLACE(description, 'corn silage', 'bale silage', 'gi'),
    updated_at = NOW()
WHERE description ILIKE '%corn silage%';
