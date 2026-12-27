import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { z } from 'zod';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { paginated, paginationSchema, type PaginationInput } from '../common/pagination.js';
import { CategoriesService } from './categories.service.js';
import {
  createCategorySchema,
  updateCategorySchema,
  type CreateCategoryInput,
  type UpdateCategoryInput,
} from './categories.schemas.js';

@Controller('api/public/product-categories')
export class PublicProductCategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Get()
  async list() {
    return success(await this.categories.listProducts());
  }
  @Get(':slug')
  async get(@Param('slug') slug: string) {
    return success(await this.categories.getProduct(slug, true));
  }
}

@Controller('api/admin/product-categories')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminProductCategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.categories.listProductsPage(pagination);
    return paginated(data, total, pagination);
  }
  @Get(':id')
  async get(@Param('id', { schema: z.uuid() }) id: string) {
    return success(await this.categories.getProduct(id));
  }
  @Post()
  async create(
    @Body({ schema: createCategorySchema }) body: CreateCategoryInput,
  ) {
    return success(
      await this.categories.createProduct(body),
      'Product category created',
    );
  }
  @Put(':id')
  async update(
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateCategorySchema }) body: UpdateCategoryInput,
  ) {
    return success(
      await this.categories.updateProduct(id, body),
      'Product category updated',
    );
  }
  @Delete(':id')
  async remove(@Param('id', { schema: z.uuid() }) id: string) {
    return success(await this.categories.removeProduct(id));
  }
}

@Controller('api/public/gallery-categories')
export class PublicGalleryCategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Get()
  async list() {
    return success(await this.categories.listGallery());
  }
  @Get(':slug')
  async get(@Param('slug') slug: string) {
    return success(await this.categories.getGallery(slug, true));
  }
}

@Controller('api/admin/gallery-categories')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminGalleryCategoriesController {
  constructor(private readonly categories: CategoriesService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.categories.listGalleryPage(pagination);
    return paginated(data, total, pagination);
  }
  @Get(':id')
  async get(@Param('id', { schema: z.uuid() }) id: string) {
    return success(await this.categories.getGallery(id));
  }
  @Post()
  async create(
    @Body({ schema: createCategorySchema }) body: CreateCategoryInput,
  ) {
    return success(
      await this.categories.createGallery(body),
      'Gallery category created',
    );
  }
  @Put(':id')
  async update(
    @Param('id', { schema: z.uuid() }) id: string,
    @Body({ schema: updateCategorySchema }) body: UpdateCategoryInput,
  ) {
    return success(
      await this.categories.updateGallery(id, body),
      'Gallery category updated',
    );
  }
  @Delete(':id')
  async remove(@Param('id', { schema: z.uuid() }) id: string) {
    return success(await this.categories.removeGallery(id));
  }
}
