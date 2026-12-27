import { Injectable, NotFoundException } from '@nestjs/common';
import * as QRCode from 'qrcode';
import { PrismaService } from '../prisma/prisma.service.js';
import type { UpdateQrInput } from './qr.schemas.js';

@Injectable()
export class QrService {
  constructor(private readonly prisma: PrismaService) {}
  async find(slug: string) {
    const qr = await this.prisma.dynamicQr.findUnique({ where: { slug } });
    if (!qr) throw new NotFoundException('QR Code not found');
    return qr;
  }
  async logScan(id: string, ip: string | undefined, userAgent: string) {
    const mobile = /Mobile|Android|iPhone/.test(userAgent);
    await this.prisma.qrScanLog.create({ data: {
      qrId: id, ipAddress: ip, userAgent,
      deviceType: mobile ? 'Mobile' : 'Desktop',
      os: mobile ? 'Mobile OS' : 'Desktop OS',
      browser: mobile ? 'Mobile Browser' : 'Web Browser',
    } });
  }
  async analytics() {
    const qr = await this.find('main');
    const site = (process.env.PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(/\/$/, '');
    const scanUrl = `${site}/r/main`;
    const [totalScans, recentLogs, qrSvg] = await Promise.all([
      this.prisma.qrScanLog.count({ where: { qrId: qr.id } }),
      this.prisma.qrScanLog.findMany({
        where: { qrId: qr.id }, orderBy: { scannedAt: 'desc' }, take: 50,
        select: { id: true, ipAddress: true, deviceType: true, os: true, browser: true, scannedAt: true },
      }),
      QRCode.toString(scanUrl, { type: 'svg', margin: 0 }),
    ]);
    return {
      qrInfo: { id: qr.id, slug: qr.slug, targetUrl: qr.targetUrl, updatedAt: qr.updatedAt },
      qrSvg, scanUrl, totalScans, recentLogs,
    };
  }
  async update(body: UpdateQrInput) {
    const targetUrl = body.new_target_url.trim();
    await this.prisma.dynamicQr.upsert({
      where: { slug: 'main' },
      create: { slug: 'main', targetUrl },
      update: { targetUrl, updatedAt: new Date() },
    });
    return { success: true };
  }
}
