BEGIN;

CREATE TABLE product_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE gallery_categories (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    slug VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Preserve each distinct legacy label. The hash suffix keeps generated slugs unique
-- even when two labels normalize to the same words.
INSERT INTO product_categories (name, slug)
SELECT DISTINCT category,
       LEFT(TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(category), '[^a-z0-9]+', '-', 'g')), 80)
       || '-' || SUBSTRING(MD5(category) FROM 1 FOR 12)
FROM products;

INSERT INTO gallery_categories (name, slug)
SELECT DISTINCT category,
       LEFT(TRIM(BOTH '-' FROM REGEXP_REPLACE(LOWER(category), '[^a-z0-9]+', '-', 'g')), 80)
       || '-' || SUBSTRING(MD5(category) FROM 1 FOR 12)
FROM gallery_items
WHERE category IS NOT NULL;

ALTER TABLE products ADD COLUMN category_id UUID;
ALTER TABLE gallery_items ADD COLUMN category_id UUID;

UPDATE products p SET category_id = c.id
FROM product_categories c WHERE p.category = c.name;

UPDATE gallery_items g SET category_id = c.id
FROM gallery_categories c WHERE g.category = c.name;

ALTER TABLE products ALTER COLUMN category_id SET NOT NULL;
ALTER TABLE products ADD CONSTRAINT products_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES product_categories(id) ON DELETE RESTRICT ON UPDATE NO ACTION;
ALTER TABLE gallery_items ADD CONSTRAINT gallery_items_category_id_fkey
    FOREIGN KEY (category_id) REFERENCES gallery_categories(id) ON DELETE RESTRICT ON UPDATE NO ACTION;

DROP INDEX idx_products_category;
DROP INDEX idx_gallery_category;
CREATE INDEX idx_products_category ON products(category_id);
CREATE INDEX idx_gallery_category ON gallery_items(category_id);

ALTER TABLE products DROP COLUMN category;
ALTER TABLE gallery_items DROP COLUMN category;

CREATE TRIGGER update_product_categories_updated_at BEFORE UPDATE ON product_categories
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();
CREATE TRIGGER update_gallery_categories_updated_at BEFORE UPDATE ON gallery_categories
    FOR EACH ROW EXECUTE PROCEDURE update_updated_at_column();

COMMIT;
