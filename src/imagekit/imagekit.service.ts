import { BadGatewayException, ConflictException, Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { createHmac, randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';
import type { ImageArea, ListImagesInput, UpdateImageInput } from './imagekit.schemas.js';

type ImagekitFile = { fileId: string; filePath: string; fileType: string; url: string; [key: string]: unknown };
const uploadUrl = 'https://upload.imagekit.io/api/v1/files/upload';

@Injectable()
export class ImagekitService {
  constructor(private readonly prisma: PrismaService) {}

  private config() {
    const privateKey = process.env.IMAGEKIT_PRIVATE_KEY;
    const publicKey = process.env.IMAGEKIT_PUBLIC_KEY;
    const urlEndpoint = process.env.IMAGEKIT_URL_ENDPOINT;
    if (!privateKey || !publicKey || !urlEndpoint) {
      throw new InternalServerErrorException('ImageKit is not configured');
    }
    return { privateKey, publicKey, urlEndpoint };
  }

  private folder(area: ImageArea) { return `/pcfl/${area}/`; }

  auth(area: ImageArea) {
    const { privateKey, publicKey, urlEndpoint } = this.config();
    const token = randomUUID();
    const expire = Math.floor(Date.now() / 1000) + 15 * 60;
    const signature = createHmac('sha1', privateKey).update(token + expire).digest('hex');
    return { uploadUrl, urlEndpoint, publicKey, token, expire, signature, folder: this.folder(area), useUniqueFileName: true };
  }

  private async request<T>(path: string, method = 'GET', body?: object): Promise<T> {
    const { privateKey } = this.config();
    let response: Response;
    try {
      response = await fetch(`https://api.imagekit.io/v1/files${path}`, {
        method,
        headers: {
          Authorization: `Basic ${Buffer.from(`${privateKey}:`).toString('base64')}`,
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        body: body ? JSON.stringify(body) : undefined,
        signal: AbortSignal.timeout(10_000),
      });
    } catch {
      throw new BadGatewayException('ImageKit is unavailable');
    }
    if (response.status === 404) throw new NotFoundException('ImageKit file not found');
    if (!response.ok) throw new BadGatewayException('ImageKit request failed');
    if (response.status === 204) return undefined as T;
    return response.json() as Promise<T>;
  }

  list(area: ImageArea, { skip, limit }: ListImagesInput) {
    const params = new URLSearchParams({ path: this.folder(area), type: 'file', fileType: 'image', skip: String(skip), limit: String(limit) });
    return this.request<ImagekitFile[]>(`?${params}`);
  }

  async get(area: ImageArea, fileId: string) {
    const file = await this.request<ImagekitFile>(`/${encodeURIComponent(fileId)}/details`);
    const endpoint = this.config().urlEndpoint.replace(/\/$/, '');
    if (file.fileId !== fileId || !file.filePath?.startsWith(this.folder(area)) ||
        file.fileType !== 'image' || typeof file.url !== 'string' ||
        !file.url.startsWith(`${endpoint}/`)) {
      throw new NotFoundException('ImageKit image not found');
    }
    return file;
  }

  async update(area: ImageArea, fileId: string, body: UpdateImageInput) {
    await this.get(area, fileId);
    return this.request<ImagekitFile>(`/${encodeURIComponent(fileId)}/details`, 'PATCH', body);
  }

  async removeGalleryImage(url: string, galleryItemId: string) {
    const endpoint = process.env.IMAGEKIT_URL_ENDPOINT?.replace(/\/$/, '');
    if (!endpoint || !url.startsWith(`${endpoint}/`)) return;

    const limit = 100;
    for (let skip = 0; ; skip += limit) {
      const files = await this.list('gallery', { skip, limit });
      const file = files.find((candidate) => candidate.url === url);
      if (file) {
        if (await this.isReferenced(url, galleryItemId)) return;
        await this.remove('gallery', file.fileId, galleryItemId);
        return;
      }
      if (files.length < limit) return;
    }
  }

  async remove(area: ImageArea, fileId: string, excludingGalleryItemId?: string) {
    const file = await this.get(area, fileId);
    const inUse = await this.isReferenced(file.url, excludingGalleryItemId);
    if (inUse) throw new ConflictException('Image is still used by a record');
    await this.request<void>(`/${encodeURIComponent(fileId)}`, 'DELETE');
  }

  private async isReferenced(url: string, excludingGalleryItemId?: string): Promise<boolean> {
    const where = { imageUrl: url };
    const counts = await Promise.all([
      this.prisma.galleryItem.count({ where: { ...where, ...(excludingGalleryItemId ? { id: { not: excludingGalleryItemId } } : {}) } }),
      this.prisma.teamMember.count({ where }),
      this.prisma.boardMember.count({ where }),
      this.prisma.product.count({ where }),
      this.prisma.heroSection.count({ where: { backgroundImageUrl: url } }),
    ]);
    return counts.some((count) => count > 0);
  }
}
