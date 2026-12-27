import { z } from 'zod';

export const updateContentSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  content: z.string().optional(),
  metadata: z.record(z.string(), z.json()).optional(),
  translations: z.record(z.string(), z.json()).optional(),
  is_published: z.boolean().optional(),
});
export type UpdateContentInput = z.infer<typeof updateContentSchema>;
