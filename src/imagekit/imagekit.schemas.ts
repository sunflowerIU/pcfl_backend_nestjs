import { z } from 'zod';

export const imageAreaSchema = z.enum(['gallery', 'team-member', 'board-member', 'product', 'hero']);
export type ImageArea = z.infer<typeof imageAreaSchema>;

export const fileIdSchema = z.string().min(1).max(255).regex(/^[A-Za-z0-9_-]+$/);
export const listImagesSchema = z.object({
  skip: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type ListImagesInput = z.infer<typeof listImagesSchema>;

export const updateImageSchema = z.object({
  description: z.string().max(2000).optional(),
  tags: z.array(z.string().min(1).max(100)).max(20).optional(),
}).refine((value) => value.description !== undefined || value.tags !== undefined);
export type UpdateImageInput = z.infer<typeof updateImageSchema>;
