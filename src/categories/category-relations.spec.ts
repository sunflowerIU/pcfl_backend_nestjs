import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ProductsService } from '../products/products.service.js';
import { GalleryService } from '../gallery/gallery.service.js';

const categoryId = '8297c264-b7c3-46a9-89a8-cb1fbf4702e6';

describe('category relations', () => {
  it('connects a product to its required category', async () => {
    const create = vi.fn().mockResolvedValue({ id: 'product' });
    const service = new ProductsService({ product: { create } } as unknown as PrismaService);
    await service.create({
      name: 'Feed', slug: 'feed', description: 'Feed product', category_id: categoryId,
    }, 'user');
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ category: { connect: { id: categoryId } } }),
      include: { category: true },
    }));
  });

  it('can clear a gallery item category', async () => {
    const update = vi.fn().mockResolvedValue({ id: 'gallery' });
    const service = new GalleryService({
      galleryItem: { findUnique: vi.fn().mockResolvedValue({ id: 'gallery' }), update },
    } as unknown as PrismaService);
    await service.update('gallery', { category_id: null });
    expect(update).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ category: { disconnect: true } }),
      include: { category: true },
    }));
  });
});
