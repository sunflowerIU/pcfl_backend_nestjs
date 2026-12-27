import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { ImagekitModule } from '../imagekit/imagekit.module.js';
import { AdminGalleryController, PublicGalleryController } from './gallery.controller.js';
import { GalleryService } from './gallery.service.js';

@Module({ imports: [AuthModule, ImagekitModule], controllers: [PublicGalleryController, AdminGalleryController], providers: [GalleryService] })
export class GalleryModule {}
