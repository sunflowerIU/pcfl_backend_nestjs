import { BadRequestException, Controller, Get, HttpCode, Param, Post, Res, UploadedFile, UseGuards, UseInterceptors } from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { z } from 'zod';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { MediaService } from './media.service.js';

@Controller('api/media')
export class PublicMediaController {
  constructor(private readonly media: MediaService) {}
  @Get(':id')
  async get(@Param('id', { schema: z.uuid() }) id: string, @Res() response: Response) {
    const media = await this.media.get(id);
    response.set({
      'Content-Type': media.fileType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=31536000, immutable',
      'Access-Control-Allow-Origin': '*',
    });
    response.send(Buffer.from(media.fileData));
  }
}

@Controller('api/admin')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminMediaController {
  constructor(private readonly media: MediaService) {}
  @Post('upload')
  @HttpCode(200)
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  async upload(@UploadedFile() file?: Express.Multer.File) {
    if (!file?.buffer?.length) throw new BadRequestException('No file uploaded or file is empty');
    return success(await this.media.create(file));
  }
}
