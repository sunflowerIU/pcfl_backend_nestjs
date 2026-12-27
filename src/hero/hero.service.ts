import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateHeroInput } from './hero.schemas.js';

@Injectable()
export class HeroService {
  constructor(private readonly prisma: PrismaService) {}
  async get() {
    const hero = await this.prisma.heroSection.findFirst({ where: { isActive: true } });
    if (!hero) throw new NotFoundException('Hero section not found');
    return hero;
  }
  async update(body: UpdateHeroInput) {
    const hero = await this.prisma.heroSection.findFirst({ where: { isActive: true } });
    const data = {
      heading: body.heading, subheading: body.subheading, description: body.description,
      primaryCtaText: body.primary_cta_text, primaryCtaLink: body.primary_cta_link,
      secondaryCtaText: body.secondary_cta_text, secondaryCtaLink: body.secondary_cta_link,
      translations: body.translations as Prisma.InputJsonValue | undefined,
      backgroundImageUrl: body.background_image_url,
      isActive: body.is_active, updatedAt: new Date(),
    };
    return hero
      ? this.prisma.heroSection.update({ where: { id: hero.id }, data })
      : this.prisma.heroSection.create({ data });
  }
}
