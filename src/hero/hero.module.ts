import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminHeroController, PublicHeroController } from './hero.controller.js';
import { HeroService } from './hero.service.js';

@Module({ imports: [AuthModule], controllers: [PublicHeroController, AdminHeroController], providers: [HeroService] })
export class HeroModule {}
