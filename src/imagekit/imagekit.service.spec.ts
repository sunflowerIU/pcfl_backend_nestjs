import { ConflictException, NotFoundException } from '@nestjs/common';
import { createHmac } from 'node:crypto';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ImagekitService } from './imagekit.service.js';

const image = { fileId: 'file_123', filePath: '/pcfl/gallery/photo.jpg', fileType: 'image', url: 'https://ik.example/photo.jpg' };
const response = (body: unknown, status = 200) => new Response(status === 204 ? null : JSON.stringify(body), { status });

describe('ImageKit service', () => {
  const count = vi.fn().mockResolvedValue(0);
  const prisma = { galleryItem: { count }, product: { count }, teamMember: { count }, boardMember: { count }, heroSection: { count } } as unknown as PrismaService;
  const service = new ImagekitService(prisma);

  beforeEach(() => {
    vi.stubEnv('IMAGEKIT_PRIVATE_KEY', 'private_test');
    vi.stubEnv('IMAGEKIT_PUBLIC_KEY', 'public_test');
    vi.stubEnv('IMAGEKIT_URL_ENDPOINT', 'https://ik.example');
    count.mockClear();
  });
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

  it('signs a short lived upload token and returns the category folder', () => {
    const before = Math.floor(Date.now() / 1000);
    const auth = service.auth('product');
    expect(auth).toMatchObject({
      publicKey: 'public_test', folder: '/pcfl/product/',
      uploadUrl: 'https://upload.imagekit.io/api/v1/files/upload', useUniqueFileName: true,
    });
    expect(auth.expire).toBeGreaterThanOrEqual(before + 900);
    expect(auth.expire).toBeLessThanOrEqual(before + 901);
    expect(auth.signature).toBe(createHmac('sha1', 'private_test').update(auth.token + auth.expire).digest('hex'));
  });

  it('uses a separate hero folder', () => {
    expect(service.auth('hero').folder).toBe('/pcfl/hero/');
  });

  it('lists only images in the selected folder', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response([image]));
    vi.stubGlobal('fetch', fetchMock);
    await expect(service.list('gallery', { skip: 10, limit: 20 })).resolves.toEqual([image]);
    const url = new URL(fetchMock.mock.calls[0][0] as string);
    expect(url.searchParams.get('path')).toBe('/pcfl/gallery/');
    expect(url.searchParams.get('fileType')).toBe('image');
    expect(url.searchParams.get('skip')).toBe('10');
  });

  it('prevents cross-folder metadata updates and deletion', async () => {
    const fetchMock = vi.fn().mockImplementation(async () => response(image));
    vi.stubGlobal('fetch', fetchMock);
    await expect(service.update('product', image.fileId, { description: 'New' })).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.remove('product', image.fileId)).rejects.toBeInstanceOf(NotFoundException);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(count).not.toHaveBeenCalled();
  });

  it('rejects a non-image asset in the selected folder', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ ...image, fileType: 'non-image' })));
    await expect(service.get('gallery', image.fileId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects a file whose ID or URL does not match the verified ImageKit asset', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValueOnce(response({ ...image, fileId: 'other' }))
      .mockResolvedValueOnce(response({ ...image, url: 'https://elsewhere.example/photo.jpg' })));
    await expect(service.get('gallery', image.fileId)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.get('gallery', image.fileId)).rejects.toBeInstanceOf(NotFoundException);
  });

  it('will not delete an image still used by a gallery record', async () => {
    const fetchMock = vi.fn().mockResolvedValue(response(image));
    vi.stubGlobal('fetch', fetchMock);
    count.mockResolvedValueOnce(1);
    await expect(service.remove('gallery', image.fileId)).rejects.toBeInstanceOf(ConflictException);
    expect(count).toHaveBeenCalledWith({ where: { imageUrl: image.url } });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('will not delete an image still used by the hero', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(response({ ...image, filePath: '/pcfl/hero/photo.jpg' })));
    count.mockResolvedValueOnce(0).mockResolvedValueOnce(0).mockResolvedValueOnce(0).mockResolvedValueOnce(0).mockResolvedValueOnce(1);
    await expect(service.remove('hero', image.fileId)).rejects.toBeInstanceOf(ConflictException);
    expect(count).toHaveBeenCalledWith({ where: { backgroundImageUrl: image.url } });
  });

  it('deletes an unused image', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(response(image)).mockResolvedValueOnce(response(null, 204));
    vi.stubGlobal('fetch', fetchMock);
    await service.remove('gallery', image.fileId);
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'DELETE' });
  });

  it('finds a gallery image by its stored URL and excludes only that gallery row', async () => {
    const firstPage = Array.from({ length: 100 }, (_, index) => ({ ...image, fileId: `other_${index}`, url: `https://ik.example/other_${index}.jpg` }));
    const fetchMock = vi.fn()
      .mockResolvedValueOnce(response(firstPage))
      .mockResolvedValueOnce(response([image]))
      .mockResolvedValueOnce(response(image))
      .mockResolvedValueOnce(response(null, 204));
    vi.stubGlobal('fetch', fetchMock);

    await service.removeGalleryImage(image.url, 'gallery-id');

    expect(new URL(fetchMock.mock.calls[1][0] as string).searchParams.get('skip')).toBe('100');
    expect(count).toHaveBeenCalledWith({ where: { imageUrl: image.url, id: { not: 'gallery-id' } } });
    expect(fetchMock.mock.calls[3][1]).toMatchObject({ method: 'DELETE' });
  });

  it('leaves external gallery URLs alone', async () => {
    const fetchMock = vi.fn();
    vi.stubGlobal('fetch', fetchMock);
    await service.removeGalleryImage('https://images.unsplash.com/photo.jpg', 'gallery-id');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('keeps an asset shared by another gallery row', async () => {
    const fetchMock = vi.fn().mockResolvedValueOnce(response([image]));
    vi.stubGlobal('fetch', fetchMock);
    count.mockResolvedValueOnce(1);
    await service.removeGalleryImage(image.url, 'gallery-id');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
