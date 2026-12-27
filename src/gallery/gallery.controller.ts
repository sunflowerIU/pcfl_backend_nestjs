import { Body, Controller, Delete, Get, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { paginated, paginationSchema, type PaginationInput } from '../common/pagination.js';
import { GalleryService } from './gallery.service.js';
import { createGallerySchema, updateGallerySchema, type CreateGalleryInput, type UpdateGalleryInput } from './gallery.schemas.js';

@Controller('api/public/gallery')
export class PublicGalleryController {
  constructor(private readonly gallery: GalleryService) {}
  @Get()
  async list() { return success(await this.gallery.list(true)); }
}

@Controller('api/admin/gallery')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminGalleryController {
  constructor(private readonly gallery: GalleryService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.gallery.listPage(pagination);
    return paginated(data, total, pagination);
  }
  @Post()
  async create(@Body({ schema: createGallerySchema }) body: CreateGalleryInput, @Req() req: AuthenticatedRequest) {
    return success(await this.gallery.create(body, req.user.id), 'Gallery item created');
  }
  @Put(':id')
  async update(@Param('id', { schema: z.uuid() }) id: string, @Body({ schema: updateGallerySchema }) body: UpdateGalleryInput) {
    return success(await this.gallery.update(id, body), 'Gallery item updated');
  }
  @Delete(':id')
  async remove(@Param('id', { schema: z.uuid() }) id: string) {
    return success(await this.gallery.remove(id), 'Gallery item deleted');
  }
}
