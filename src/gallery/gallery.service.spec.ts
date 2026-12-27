import { describe, expect, it, vi } from 'vitest';
import type { ImagekitService } from '../imagekit/imagekit.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { GalleryService } from './gallery.service.js';

describe('gallery creator audit ID', () => {
  it('stores the creator UUID directly', async () => {
    const create = vi.fn().mockResolvedValue({});
    const service = new GalleryService(
      { galleryItem: { create } } as unknown as PrismaService,
      {} as ImagekitService,
    );
    await service.create({ title: 'Farm', image_url: 'https://example.com/farm.jpg' }, 'user-id');
    expect(create).toHaveBeenCalledWith(expect.objectContaining({
      data: expect.objectContaining({ createdBy: 'user-id' }),
    }));
  });
});
