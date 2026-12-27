import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { ImagekitService } from '../imagekit/imagekit.service.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import type {
  CreateGalleryInput,
  UpdateGalleryInput,
} from './gallery.schemas.js';

@Injectable()
export class GalleryService {
  constructor(private readonly prisma: PrismaService, private readonly imagekit: ImagekitService) {}
  list(publishedOnly = false) {
    return this.prisma.galleryItem.findMany({
      where: publishedOnly ? { isPublished: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: { category: true },
    });
  }
  async listPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.galleryItem.findMany({
        ...pageArgs(pagination),
        orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'desc' as const }, { id: 'asc' as const }],
        include: { category: true },
      }),
      this.prisma.galleryItem.count(),
    ]);
  }
  async create(body: CreateGalleryInput, userId: string) {
    try {
      return await this.prisma.galleryItem.create({
        data: {
          title: body.title,
          description: body.description,
          imageUrl: body.image_url,
          ...(body.category_id
            ? { category: { connect: { id: body.category_id } } }
            : {}),
          sortOrder: body.sort_order ?? 0,
          isPublished: body.is_published ?? true,
          translations: (body.translations ?? {}) as Prisma.InputJsonValue,
          createdBy: userId,
        },
        include: { category: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Gallery category not found');
      }
      throw error;
    }
  }
  async update(id: string, body: UpdateGalleryInput) {
    if (
      !(await this.prisma.galleryItem.findUnique({
        where: { id },
        select: { id: true },
      }))
    ) {
      throw new NotFoundException('Gallery item not found');
    }
    try {
      return await this.prisma.galleryItem.update({
        where: { id },
        data: {
          title: body.title,
          description: body.description,
          imageUrl: body.image_url,
          ...(body.category_id !== undefined
            ? {
                category: body.category_id
                  ? { connect: { id: body.category_id } }
                  : { disconnect: true },
              }
            : {}),
          sortOrder: body.sort_order,
          isPublished: body.is_published,
          translations: body.translations as Prisma.InputJsonValue | undefined,
          updatedAt: new Date(),
        },
        include: { category: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Gallery category not found');
      }
      throw error;
    }
  }
  async remove(id: string) {
    const item = await this.prisma.galleryItem.findUnique({
      where: { id },
      select: { imageUrl: true },
    });
    if (!item) throw new NotFoundException('Gallery item not found');
    await this.imagekit.removeGalleryImage(item.imageUrl, id);
    await this.prisma.galleryItem.delete({ where: { id } });
    return {};
  }
}
