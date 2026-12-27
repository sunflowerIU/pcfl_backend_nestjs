import { Injectable } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateCompanyDetailsInput } from './company-details.schemas.js';

@Injectable()
export class CompanyDetailsService {
  constructor(private readonly prisma: PrismaService) {}

  async get() {
    return this.prisma.companyDetails.upsert({
      where: { id: 1 },
      create: { id: 1 },
      update: {},
    });
  }

  async update(body: UpdateCompanyDetailsInput) {
    return this.prisma.companyDetails.upsert({
      where: { id: 1 },
      create: {
        id: 1,
        officeLocation: body.office_location,
        primaryEmail: body.primary_email,
        secondaryEmails: body.secondary_emails,
        contactNumbers: body.contact_numbers,
        socialLinks: body.social_links as Prisma.InputJsonValue,
      },
      update: {
        officeLocation: body.office_location,
        primaryEmail: body.primary_email,
        secondaryEmails: body.secondary_emails,
        contactNumbers: body.contact_numbers,
        socialLinks: body.social_links as Prisma.InputJsonValue,
        updatedAt: new Date(),
      },
    });
  }
}
