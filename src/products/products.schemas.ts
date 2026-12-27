import { z } from 'zod';

export const createProductSchema = z.object({
  name: z.string().min(1).max(255),
  slug: z.string().min(1).max(255),
  description: z.string().min(1),
  short_description: z.string().optional(),
  category_id: z.uuid(),
  image_url: z.string().optional(),
  is_published: z.boolean().optional(),
  sort_order: z.int().optional(),
  features: z.array(z.json()).optional(),
  translations: z.record(z.string(), z.json()).optional(),
});
export const updateProductSchema = createProductSchema.partial();
export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
