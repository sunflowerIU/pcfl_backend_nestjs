import { z } from 'zod';

export const createTeamMemberSchema = z.object({
  full_name: z.string().min(1).max(255),
  title: z.string().min(1).max(255),
  honorifics: z.string().max(12).nullable().optional(),
  bio: z.string().optional(),
  translations: z.record(z.string(), z.json()).optional(),
  image_url: z.string().optional(),
  display_order: z.int().positive().max(2147483647),
  is_published: z.boolean().optional(),
});
export const updateTeamMemberSchema = createTeamMemberSchema.partial();
export type CreateTeamMemberInput = z.infer<typeof createTeamMemberSchema>;
export type UpdateTeamMemberInput = z.infer<typeof updateTeamMemberSchema>;
