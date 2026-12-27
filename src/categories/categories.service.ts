import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import type {
  CreateCategoryInput,
  UpdateCategoryInput,
} from './categories.schemas.js';

function categoryError(error: unknown, label: string): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002')
      throw new ConflictException(`${label} category slug already exists`);
    if (error.code === 'P2003')
      throw new ConflictException(`${label} category is in use`);
  }
  throw error;
}

@Injectable()
export class CategoriesService {
  constructor(private readonly prisma: PrismaService) {}

  listProducts() {
    return this.prisma.productCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }
  listGallery() {
    return this.prisma.galleryCategory.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
  }
  listProductsPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.productCategory.findMany({ ...pageArgs(pagination), orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }] }),
      this.prisma.productCategory.count(),
    ]);
  }
  listGalleryPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.galleryCategory.findMany({ ...pageArgs(pagination), orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }, { id: 'asc' }] }),
      this.prisma.galleryCategory.count(),
    ]);
  }

  async getProduct(id: string, bySlug = false) {
    const item = await this.prisma.productCategory.findUnique({
      where: bySlug ? { slug: id } : { id },
    });
    if (!item) throw new NotFoundException('Product category not found');
    return item;
  }
  async getGallery(id: string, bySlug = false) {
    const item = await this.prisma.galleryCategory.findUnique({
      where: bySlug ? { slug: id } : { id },
    });
    if (!item) throw new NotFoundException('Gallery category not found');
    return item;
  }

  async createProduct(body: CreateCategoryInput) {
    try {
      return await this.prisma.productCategory.create({
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          sortOrder: body.sort_order ?? 0,
        },
      });
    } catch (error) {
      categoryError(error, 'Product');
    }
  }
  async createGallery(body: CreateCategoryInput) {
    try {
      return await this.prisma.galleryCategory.create({
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          sortOrder: body.sort_order ?? 0,
        },
      });
    } catch (error) {
      categoryError(error, 'Gallery');
    }
  }

  async updateProduct(id: string, body: UpdateCategoryInput) {
    await this.getProduct(id);
    try {
      return await this.prisma.productCategory.update({
        where: { id },
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          sortOrder: body.sort_order,
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      categoryError(error, 'Product');
    }
  }
  async updateGallery(id: string, body: UpdateCategoryInput) {
    await this.getGallery(id);
    try {
      return await this.prisma.galleryCategory.update({
        where: { id },
        data: {
          name: body.name,
          slug: body.slug,
          description: body.description,
          sortOrder: body.sort_order,
          updatedAt: new Date(),
        },
      });
    } catch (error) {
      categoryError(error, 'Gallery');
    }
  }

  async removeProduct(id: string) {
    await this.getProduct(id);
    try {
      await this.prisma.productCategory.delete({ where: { id } });
      return { message: 'Product category deleted' };
    } catch (error) {
      categoryError(error, 'Product');
    }
  }
  async removeGallery(id: string) {
    await this.getGallery(id);
    try {
      await this.prisma.galleryCategory.delete({ where: { id } });
      return { message: 'Gallery category deleted' };
    } catch (error) {
      categoryError(error, 'Gallery');
    }
  }
}
