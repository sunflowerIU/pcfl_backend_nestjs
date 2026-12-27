import { describe, expect, it, vi } from 'vitest';
import { ContentService } from './content.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';

describe('About content', () => {
  it('loads all published About sections', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new ContentService({ contentBlock: { findMany } } as unknown as PrismaService);

    await service.about();

    expect(findMany).toHaveBeenCalledWith({
      where: {
        key: { in: ['about_company', 'chairman_message', 'mission', 'vision'] },
        isPublished: true,
      },
      orderBy: { key: 'asc' },
    });
  });
});

describe('content on an empty database', () => {
  it('creates a content block through the existing PUT operation', async () => {
    const create = vi.fn();
    const service = new ContentService({ contentBlock: {
      findUnique: vi.fn().mockResolvedValue(null), create,
    } } as unknown as PrismaService);
    await service.update('about_company', { title: 'About', content: 'Text' }, 'user-id');
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({
      key: 'about_company', title: 'About', content: 'Text', updatedBy: 'user-id',
    }) });
  });
});
