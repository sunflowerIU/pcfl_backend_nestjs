import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import {
  AdminGalleryCategoriesController,
  AdminProductCategoriesController,
  PublicGalleryCategoriesController,
  PublicProductCategoriesController,
} from './categories.controller.js';
import { CategoriesService } from './categories.service.js';

@Module({
  imports: [AuthModule],
  controllers: [
    PublicProductCategoriesController,
    AdminProductCategoriesController,
    PublicGalleryCategoriesController,
    AdminGalleryCategoriesController,
  ],
  providers: [CategoriesService],
})
export class CategoriesModule {}
