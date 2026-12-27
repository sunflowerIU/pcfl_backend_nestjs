import { z } from 'zod';

export const createBoardMemberSchema = z.object({
  full_name: z.string().min(1).max(255),
  title: z.string().min(1).max(255),
  honorifics: z.string().max(12).nullable().optional(),
  bio: z.string().optional(),
  translations: z.record(z.string(), z.json()).optional(),
  image_url: z.string().optional(),
  sort_order: z.int().optional(),
  is_published: z.boolean().optional(),
});
export const updateBoardMemberSchema = createBoardMemberSchema.partial();
export type CreateBoardMemberInput = z.infer<typeof createBoardMemberSchema>;
export type UpdateBoardMemberInput = z.infer<typeof updateBoardMemberSchema>;
