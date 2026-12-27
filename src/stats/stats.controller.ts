import { Controller, Get, UseGuards } from '@nestjs/common';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { StatsService } from './stats.service.js';

@Controller('api/admin/stats')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class StatsController {
  constructor(private readonly stats: StatsService) {}
  @Get()
  async get() { return success(await this.stats.get()); }
}
