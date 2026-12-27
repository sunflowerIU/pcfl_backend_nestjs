import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}
  async get() {
    const [totalProducts, publishedProducts, totalGalleryItems, totalEmployees, activeEmployees] = await Promise.all([
      this.prisma.product.count(),
      this.prisma.product.count({ where: { isPublished: true } }),
      this.prisma.galleryItem.count(),
      this.prisma.user.count(),
      this.prisma.user.count({ where: { isActive: true } }),
    ]);
    return { totalProducts, publishedProducts, totalGalleryItems, totalEmployees, activeEmployees };
  }
}
