import { ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CategoriesService } from './categories.service.js';

describe('CategoriesService', () => {
  it('creates categories in their separate tables', async () => {
    const productCreate = vi.fn().mockResolvedValue({ id: 'product-id' });
    const galleryCreate = vi.fn().mockResolvedValue({ id: 'gallery-id' });
    const service = new CategoriesService({
      productCategory: { create: productCreate },
      galleryCategory: { create: galleryCreate },
    } as unknown as PrismaService);
    await service.createProduct({ name: 'Feed', slug: 'feed' });
    await service.createGallery({ name: 'Feed', slug: 'feed' });
    expect(productCreate).toHaveBeenCalledWith({
      data: {
        name: 'Feed',
        slug: 'feed',
        description: undefined,
        sortOrder: 0,
      },
    });
    expect(galleryCreate).toHaveBeenCalledWith({
      data: {
        name: 'Feed',
        slug: 'feed',
        description: undefined,
        sortOrder: 0,
      },
    });
  });

  it('rejects deleting a category used by a product', async () => {
    const deleteCategory = vi
      .fn()
      .mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError(
          'Foreign key constraint failed',
          { code: 'P2003', clientVersion: '7.10.1' },
        ),
      );
    const service = new CategoriesService({
      productCategory: {
        findUnique: vi.fn().mockResolvedValue({ id: 'used' }),
        delete: deleteCategory,
      },
    } as unknown as PrismaService);
    await expect(service.removeProduct('used')).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('returns not found for an unknown category', async () => {
    const service = new CategoriesService({
      galleryCategory: { findUnique: vi.fn().mockResolvedValue(null) },
    } as unknown as PrismaService);
    await expect(service.getGallery('missing')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });
});
