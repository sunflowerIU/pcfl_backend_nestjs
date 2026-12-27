import { Controller, Get, Head, Res } from '@nestjs/common';
import type { Response } from 'express';
import { PrismaService } from './prisma/prisma.service.js';

@Controller()
export class AppController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  root() {
    return 'Server is operational';
  }

  @Head()
  head() {}

  @Get('health')
  async health(@Res({ passthrough: true }) response: Response) {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'ok', database: 'connected' };
    } catch {
      response.status(503);
      return { status: 'degraded', database: 'unreachable' };
    }
  }
}
