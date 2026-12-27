import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ImagekitController } from './imagekit.controller.js';
import { ImagekitService } from './imagekit.service.js';

@Module({ imports: [AuthModule], controllers: [ImagekitController], providers: [ImagekitService], exports: [ImagekitService] })
export class ImagekitModule {}
