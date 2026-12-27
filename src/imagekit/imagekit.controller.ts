import { Body, Controller, Delete, Get, HttpCode, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { ImagekitService } from './imagekit.service.js';
import { fileIdSchema, imageAreaSchema, listImagesSchema, updateImageSchema } from './imagekit.schemas.js';
import type { ImageArea, ListImagesInput, UpdateImageInput } from './imagekit.schemas.js';

@Controller('api/admin/imagekit')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class ImagekitController {
  constructor(private readonly imagekit: ImagekitService) {}

  @Post([':area/auth', ':area/upload-auth'])
  @HttpCode(200)
  auth(@Param('area', { schema: imageAreaSchema }) area: ImageArea) {
    return success(this.imagekit.auth(area));
  }

  @Get(':area/files')
  async list(@Param('area', { schema: imageAreaSchema }) area: ImageArea,
    @Query({ schema: listImagesSchema }) query: ListImagesInput) {
    return success(await this.imagekit.list(area, query));
  }

  @Get(':area/files/:fileId')
  async get(@Param('area', { schema: imageAreaSchema }) area: ImageArea,
    @Param('fileId', { schema: fileIdSchema }) fileId: string) {
    return success(await this.imagekit.get(area, fileId));
  }

  @Patch(':area/files/:fileId')
  async update(@Param('area', { schema: imageAreaSchema }) area: ImageArea,
    @Param('fileId', { schema: fileIdSchema }) fileId: string,
    @Body({ schema: updateImageSchema }) body: UpdateImageInput) {
    return success(await this.imagekit.update(area, fileId, body));
  }

  @Delete(':area/files/:fileId')
  async remove(@Param('area', { schema: imageAreaSchema }) area: ImageArea,
    @Param('fileId', { schema: fileIdSchema }) fileId: string) {
    await this.imagekit.remove(area, fileId);
    return success({});
  }
}
