import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { CompanyDetailsService } from './company-details.service.js';
import { updateCompanyDetailsSchema } from './company-details.schemas.js';

const details = {
  office_location: 'Kathmandu',
  primary_email: 'hello@example.com',
  secondary_emails: ['sales@example.com'],
  contact_numbers: ['+977 123456789'],
  social_links: { facebook: 'https://facebook.com/example', whatsapp: 'https://wa.me/977123456789' },
};

describe('CompanyDetailsService', () => {
  it('reads the singleton record', async () => {
    const upsert = vi.fn().mockResolvedValue(details);
    const service = new CompanyDetailsService({ companyDetails: { upsert } } as unknown as PrismaService);

    await expect(service.get()).resolves.toEqual(details);
    expect(upsert).toHaveBeenCalledWith({ where: { id: 1 }, create: { id: 1 }, update: {} });
  });

  it('upserts the singleton record with contact lists and social links', async () => {
    const upsert = vi.fn().mockResolvedValue(details);
    const service = new CompanyDetailsService({ companyDetails: { upsert } } as unknown as PrismaService);

    await service.update(details);

    expect(upsert).toHaveBeenCalledWith({
      where: { id: 1 },
      create: {
        id: 1,
        officeLocation: details.office_location,
        primaryEmail: details.primary_email,
        secondaryEmails: details.secondary_emails,
        contactNumbers: details.contact_numbers,
        socialLinks: details.social_links,
      },
      update: expect.objectContaining({
        officeLocation: details.office_location,
        primaryEmail: details.primary_email,
        secondaryEmails: details.secondary_emails,
        contactNumbers: details.contact_numbers,
        socialLinks: details.social_links,
        updatedAt: expect.any(Date),
      }),
    });
  });
});

describe('company details validation', () => {
  it('accepts additional social platforms and rejects invalid contacts', () => {
    expect(updateCompanyDetailsSchema.safeParse({ ...details, social_links: { ...details.social_links, threads: 'https://threads.net/@example' } }).success).toBe(true);
    expect(updateCompanyDetailsSchema.safeParse({ ...details, secondary_emails: ['invalid'] }).success).toBe(false);
    expect(updateCompanyDetailsSchema.safeParse({ ...details, social_links: { facebook: 'invalid' } }).success).toBe(false);
    expect(updateCompanyDetailsSchema.safeParse({ ...details, social_links: { facebook: 'javascript:alert(1)' } }).success).toBe(false);
  });
});
