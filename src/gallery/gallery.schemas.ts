import { z } from 'zod';

export const createGallerySchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  image_url: z.string().min(1),
  category_id: z.uuid().nullable().optional(),
  translations: z.record(z.string(), z.json()).optional(),
  sort_order: z.int().optional(),
  is_published: z.boolean().optional(),
});
export const updateGallerySchema = createGallerySchema.partial();
export type CreateGalleryInput = z.infer<typeof createGallerySchema>;
export type UpdateGalleryInput = z.infer<typeof updateGallerySchema>;
