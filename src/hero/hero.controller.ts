import { Body, Controller, Get, Put, UseGuards } from '@nestjs/common';
import { AdminAccessGuard } from '../auth/admin-access.guard.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { success } from '../common/response.js';
import { HeroService } from './hero.service.js';
import { updateHeroSchema, type UpdateHeroInput } from './hero.schemas.js';

@Controller('api/public/hero')
export class PublicHeroController {
  constructor(private readonly hero: HeroService) {}
  @Get()
  async get() { return success(await this.hero.get()); }
}

@Controller('api/admin/hero')
@UseGuards(JwtAuthGuard, AdminAccessGuard)
export class AdminHeroController {
  constructor(private readonly hero: HeroService) {}
  @Put()
  async update(@Body({ schema: updateHeroSchema }) body: UpdateHeroInput) {
    return success(await this.hero.update(body), 'Hero section updated');
  }
}
