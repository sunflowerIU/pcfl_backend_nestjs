import { z } from 'zod';

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).max(1_000_000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

export function pageArgs({ page, limit }: PaginationInput) {
  return { skip: (page - 1) * limit, take: limit };
}

export function paginated<T>(data: T[], total: number, { page, limit }: PaginationInput) {
  return {
    success: true,
    data,
    pagination: { page, limit, total, total_pages: Math.ceil(total / limit) },
  };
}
