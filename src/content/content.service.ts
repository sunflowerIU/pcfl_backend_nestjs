import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import type { UpdateContentInput } from './content.schemas.js';

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}
  list() { return this.prisma.contentBlock.findMany({ orderBy: { key: 'asc' } }); }
  listPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.contentBlock.findMany({ ...pageArgs(pagination), orderBy: [{ key: 'asc' }, { id: 'asc' }] }),
      this.prisma.contentBlock.count(),
    ]);
  }
  about() {
    return this.prisma.contentBlock.findMany({
      where: {
        key: { in: ['about_company', 'chairman_message', 'mission', 'vision'] },
        isPublished: true,
      },
      orderBy: { key: 'asc' },
    });
  }
  async get(key: string) {
    const block = await this.prisma.contentBlock.findFirst({ where: { key, isPublished: true } });
    if (!block) throw new NotFoundException('Content not found');
    return block;
  }
  async update(key: string, body: UpdateContentInput, userId: string) {
    const existing = await this.prisma.contentBlock.findUnique({ where: { key }, select: { id: true } });
    const data = {
      title: body.title, content: body.content,
      metadata: body.metadata as Prisma.InputJsonValue | undefined,
      translations: body.translations as Prisma.InputJsonValue | undefined,
      isPublished: body.is_published, updatedBy: userId, updatedAt: new Date(),
    };
    if (existing) return this.prisma.contentBlock.update({ where: { key }, data });
    if (!body.title || body.content === undefined) {
      throw new BadRequestException('Title and content are required for a new content block');
    }
    return this.prisma.contentBlock.create({ data: { ...data, key, title: body.title, content: body.content } });
  }
}
