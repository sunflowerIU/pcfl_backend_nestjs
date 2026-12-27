import { Injectable, NotFoundException, UnsupportedMediaTypeException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service.js';

const allowed = new Set(['image/jpeg', 'image/png', 'image/webp', 'image/gif']);

export function validImageSignature(type: string, bytes: Buffer) {
  if (type === 'image/jpeg') return bytes.subarray(0, 3).equals(Buffer.from([0xff, 0xd8, 0xff]));
  if (type === 'image/png') return bytes.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
  if (type === 'image/webp') return bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  if (type === 'image/gif') return ['GIF87a', 'GIF89a'].includes(bytes.toString('ascii', 0, 6));
  return false;
}

@Injectable()
export class MediaService {
  constructor(private readonly prisma: PrismaService) {}
  async create(file: Express.Multer.File) {
    if (!allowed.has(file.mimetype)) throw new UnsupportedMediaTypeException('Only JPEG, PNG, WebP, and GIF images are accepted');
    if (!validImageSignature(file.mimetype, file.buffer)) {
      throw new UnsupportedMediaTypeException('The uploaded file content does not match its image type');
    }
    const id = randomUUID();
    await this.prisma.media.create({ data: {
      id, fileName: file.originalname, fileType: file.mimetype, fileData: new Uint8Array(file.buffer),
    } });
    const base = (process.env.PUBLIC_API_URL ?? 'http://localhost:8080').replace(/\/$/, '');
    return { success: true, id, url: `${base}/api/media/${id}` };
  }
  async get(id: string) {
    const media = await this.prisma.media.findUnique({ where: { id } });
    if (!media) throw new NotFoundException('Media item not found');
    return media;
  }
}
