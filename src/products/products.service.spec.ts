import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ProductsService } from './products.service.js';

describe('product creator audit ID', () => {
  it('stores the creator UUID directly', async () => {
    const create = vi.fn().mockResolvedValue({});
    const service = new ProductsService({ product: { create } } as unknown as PrismaService);
    await service.create({ name: 'Feed', slug: 'feed', description: 'Feed', category_id: 'category-id' }, 'user-id');
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ createdBy: 'user-id' }),
    }));
  });
});
