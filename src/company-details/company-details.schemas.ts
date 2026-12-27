import { z } from 'zod';

export const updateCompanyDetailsSchema = z.object({
  office_location: z.string().trim().max(1000),
  primary_email: z.email().max(255),
  secondary_emails: z.array(z.email().max(255)).max(20),
  contact_numbers: z.array(z.string().trim().min(1).max(50)).max(30),
  social_links: z.record(
    z.string().regex(/^[a-z][a-z0-9_-]{0,49}$/),
    z.url().max(2048).refine((value) => /^https?:\/\//i.test(value), 'Use an HTTP or HTTPS URL'),
  ),
});

export type UpdateCompanyDetailsInput = z.infer<typeof updateCompanyDetailsSchema>;
