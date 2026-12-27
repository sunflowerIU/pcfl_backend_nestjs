import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ProductsService } from '../products/products.service.js';
import { pageArgs, paginated, paginationSchema } from './pagination.js';

describe('admin pagination', () => {
  it('defaults page and limit and rejects invalid limits', () => {
    expect(paginationSchema.parse({})).toEqual({ page: 1, limit: 20 });
    expect(paginationSchema.parse({ page: '2', limit: '10' })).toEqual({ page: 2, limit: 10 });
    for (const input of [{ limit: '0' }, { limit: '101' }, { page: '0' }, { page: '1.5' }, { limit: 'abc' }]) {
      expect(paginationSchema.safeParse(input).success).toBe(false);
    }
  });

  it('uses database paging and includes total page metadata', async () => {
    const findMany = vi.fn().mockResolvedValue([{ id: 'product-2' }]);
    const count = vi.fn().mockResolvedValue(23);
    const service = new ProductsService({ product: { findMany, count } } as unknown as PrismaService);
    const pagination = { page: 2, limit: 10 };
    const [data, total] = await service.listPage(pagination);
    expect(findMany).toHaveBeenCalledWith(expect.objectContaining(pageArgs(pagination)));
    expect(count).toHaveBeenCalledOnce();
    expect(paginated(data, total, pagination)).toEqual({
      success: true,
      data: [{ id: 'product-2' }],
      pagination: { page: 2, limit: 10, total: 23, total_pages: 3 },
    });
  });
});
