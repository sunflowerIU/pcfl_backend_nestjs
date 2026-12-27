import { Body, Controller, Get, Param, Put, Query, Req, UseGuards } from '@nestjs/common';
import { z } from 'zod';
import type { AuthenticatedRequest } from '../auth/auth.types.js';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { paginated, paginationSchema, type PaginationInput } from '../common/pagination.js';
import { ContentService } from './content.service.js';
import { updateContentSchema, type UpdateContentInput } from './content.schemas.js';

@Controller('api/public')
export class PublicContentController {
  constructor(private readonly content: ContentService) {}
  @Get('about')
  async about() { return success(await this.content.about()); }
  @Get('contact-info')
  async contact() { return success(await this.content.get('contact_info')); }
  @Get('content/:key')
  async get(@Param('key', { schema: z.string().min(1).max(100) }) key: string) { return success(await this.content.get(key)); }
}

@Controller('api/admin/content')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminContentController {
  constructor(private readonly content: ContentService) {}
  @Get()
  async list(@Query({ schema: paginationSchema }) pagination: PaginationInput) {
    const [data, total] = await this.content.listPage(pagination);
    return paginated(data, total, pagination);
  }
  @Put(':key')
  async update(@Param('key', { schema: z.string().min(1).max(100) }) key: string, @Body({ schema: updateContentSchema }) body: UpdateContentInput, @Req() req: AuthenticatedRequest) {
    return success(await this.content.update(key, body, req.user.id), 'Content updated successfully');
  }
}
