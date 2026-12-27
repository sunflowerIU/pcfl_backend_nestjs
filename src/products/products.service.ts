import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import type {
  CreateProductInput,
  UpdateProductInput,
} from './products.schemas.js';

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  list(publishedOnly = false) {
    return this.prisma.product.findMany({
      where: publishedOnly ? { isPublished: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'desc' }],
      include: { category: true },
    });
  }

  async listPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.product.findMany({
        ...pageArgs(pagination),
        orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'desc' as const }, { id: 'asc' as const }],
        include: { category: true },
      }),
      this.prisma.product.count(),
    ]);
  }

  async get(id: string, publishedOnly = false) {
    const item = await this.prisma.product.findFirst({
      where: publishedOnly ? { slug: id, isPublished: true } : { id },
      include: { category: true },
    });
    if (!item) throw new NotFoundException('Product not found');
    return item;
  }

  async create(body: CreateProductInput, userId: string) {
    try {
      return await this.prisma.product.create({
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          shortDescription: body.short_description,
          category: { connect: { id: body.category_id } },
          imageUrl: body.image_url,
          isPublished: body.is_published ?? false,
          sortOrder: body.sort_order ?? 0,
          features: (body.features ?? []) as Prisma.InputJsonValue,
          translations: (body.translations ?? {}) as Prisma.InputJsonValue,
          createdBy: userId,
        },
        include: { category: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Product slug already exists');
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Product category not found');
      }
      throw error;
    }
  }

  async update(id: string, body: UpdateProductInput) {
    await this.get(id);
    try {
      return await this.prisma.product.update({
        where: { id },
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          shortDescription: body.short_description,
          ...(body.category_id
            ? { category: { connect: { id: body.category_id } } }
            : {}),
          imageUrl: body.image_url,
          isPublished: body.is_published,
          sortOrder: body.sort_order,
          features: body.features as Prisma.InputJsonValue | undefined,
          translations: body.translations as Prisma.InputJsonValue | undefined,
          updatedAt: new Date(),
        },
        include: { category: true },
      });
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictException('Product slug already exists');
      }
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        throw new NotFoundException('Product category not found');
      }
      throw error;
    }
  }

  async remove(id: string) {
    await this.get(id);
    await this.prisma.product.delete({ where: { id } });
    return { message: 'Product deleted' };
  }
}
