import { describe, expect, it } from 'vitest';
import { createCategorySchema } from './categories.schemas.js';
import { createProductSchema } from '../products/products.schemas.js';
import { updateGallerySchema } from '../gallery/gallery.schemas.js';

describe('category inputs', () => {
  it('requires a valid slug and product category id', () => {
    expect(
      createCategorySchema.safeParse({ name: 'Feed', slug: 'feed' }).success,
    ).toBe(true);
    expect(
      createCategorySchema.safeParse({ name: 'Feed', slug: 'Feed Name' })
        .success,
    ).toBe(false);
    expect(
      createProductSchema.safeParse({
        name: 'Feed',
        slug: 'feed',
        description: 'Food',
      }).success,
    ).toBe(false);
  });

  it('permits clearing an optional gallery category', () => {
    expect(updateGallerySchema.safeParse({ category_id: null }).success).toBe(
      true,
    );
  });
});
