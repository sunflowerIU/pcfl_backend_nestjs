import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { PrismaModule } from './prisma/prisma.module.js';
import { AuthModule } from './auth/auth.module.js';
import { ProductsModule } from './products/products.module.js';
import { GalleryModule } from './gallery/gallery.module.js';
import { CategoriesModule } from './categories/categories.module.js';
import { ContentModule } from './content/content.module.js';
import { HeroModule } from './hero/hero.module.js';
import { EmployeesModule } from './users/employees.module.js';
import { BoardMembersModule } from './board-members/board-members.module.js';
import { TeamMembersModule } from './team-members/team-members.module.js';
// import { MediaModule } from './media/media.module.js';
// import { QrModule } from './qr/qr.module.js';
import { StatsModule } from './stats/stats.module.js';
import { ImagekitModule } from './imagekit/imagekit.module.js';
import { CompanyDetailsModule } from './company-details/company-details.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProductsModule,
    GalleryModule,
    CategoriesModule,
    ContentModule,
    HeroModule,
    EmployeesModule,
    BoardMembersModule,
    TeamMembersModule,
    // MediaModule,
    // QrModule,
    StatsModule,
    ImagekitModule,
    CompanyDetailsModule,
  ],
  controllers: [AppController],
})
export class AppModule {}
