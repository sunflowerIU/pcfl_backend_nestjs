import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import { success } from '../common/response.js';
import { paginated, paginationSchema, type PaginationInput } from '../common/pagination.js';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { ProductsService } from './products.service.js';
import { createProductSchema, updateProductSchema, type CreateProductInput, type UpdateProductInput } from './products.schemas.js';

@Controller('api/public/products')
export class PublicProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get()
  async list() { return success(await this.products.list(true)); }
  @Get(':slug')
  async get(@Param('slug', { schema: z.string().min(1).max(255) }) slug: string) { return success(await this.products.get(slug, true)); }
}

@Controller('api/admin/products')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminProductsController {
  constructor(private readonly products: ProductsService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.products.listPage(pagination);
    return paginated(data, total, pagination);
  }
  @Get(':id')
  async get(@Param('id', { schema: z.uuid() }) id: string) { return success(await this.products.get(id)); }
  @Post()
  async create(@Body({ schema: createProductSchema }) body: CreateProductInput, @Req() req: AuthenticatedRequest) {
    return success(await this.products.create(body, req.user.id), 'Product created successfully');
  }
  @Put(':id')
  async update(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateProductSchema }) body: UpdateProductInput) {
    return success(await this.products.update(id, body), 'Product updated successfully');
  }
  @Delete(':id')
  async remove(@Param('id', { schema: z.uuid() }) id: string) { return success(await this.products.remove(id)); }
}
