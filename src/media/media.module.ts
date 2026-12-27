import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminMediaController, PublicMediaController } from './media.controller.js';
import { MediaService } from './media.service.js';

@Module({ imports: [AuthModule], controllers: [PublicMediaController, AdminMediaController], providers: [MediaService] })
export class MediaModule {}
