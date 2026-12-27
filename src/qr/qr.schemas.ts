import { z } from 'zod';

export const updateQrSchema = z.object({
  new_target_url: z.url().max(2048).refine((url) => /^https?:\/\//i.test(url), 'HTTP or HTTPS URL required'),
});
export type UpdateQrInput = z.infer<typeof updateQrSchema>;
