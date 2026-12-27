import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AdminContentController, PublicContentController } from './content.controller.js';
import { ContentService } from './content.service.js';

@Module({ imports: [AuthModule], controllers: [PublicContentController, AdminContentController], providers: [ContentService] })
export class ContentModule {}
