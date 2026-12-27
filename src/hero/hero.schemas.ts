import { z } from 'zod';

export const updateHeroSchema = z.object({
  heading: z.string().max(500).optional(),
  subheading: z.string().max(500).optional(),
  description: z.string().optional(),
  primary_cta_text: z.string().max(100).optional(),
  primary_cta_link: z.string().max(255).optional(),
  secondary_cta_text: z.string().max(100).optional(),
  secondary_cta_link: z.string().max(255).optional(),
  translations: z.record(z.string(), z.json()).optional(),
  background_image_url: z.string().optional(),
  is_active: z.boolean().optional(),
});
export type UpdateHeroInput = z.infer<typeof updateHeroSchema>;
