import { Body, Controller, Get, Param, Put, Req, Res, UseGuards } from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { QrService } from './qr.service.js';
import { updateQrSchema, type UpdateQrInput } from './qr.schemas.js';

@Controller('r')
export class QrRedirectController {
  constructor(private readonly qr: QrService) {}
  @Get(':slug')
  async redirect(@Param('slug', { schema: z.string().max(50).regex(/^[a-z0-9-]+$/) }) slug: string, @Req() req: Request, @Res() res: Response) {
    const qr = await this.qr.find(slug);
    void this.qr.logScan(qr.id, req.ip, req.headers['user-agent'] ?? '').catch(() => undefined);
    res.redirect(302, qr.targetUrl);
  }
}

@Controller('api/admin/qr')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminQrController {
  constructor(private readonly qr: QrService) {}
  @Get()
  analytics() { return this.qr.analytics(); }
  @Put()
  update(@Body({ schema: updateQrSchema }) body: UpdateQrInput) { return this.qr.update(body); }
}
