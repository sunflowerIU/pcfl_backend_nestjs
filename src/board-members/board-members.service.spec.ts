import { BadRequestException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { PrismaService } from '../prisma/prisma.service.js';
import { createBoardMemberSchema, updateBoardMemberSchema } from './board-members.schemas.js';
import { BoardMembersService } from './board-members.service.js';

describe('board member honorifics', () => {
  it('validates and saves optional honorifics', async () => {
    const member = { full_name: 'A', title: 'B' };
    expect(createBoardMemberSchema.safeParse({ ...member, honorifics: 'Dr.' }).success).toBe(true);
    expect(createBoardMemberSchema.safeParse({ ...member, honorifics: null }).success).toBe(true);
    expect(createBoardMemberSchema.safeParse({ ...member, honorifics: 'x'.repeat(13) }).success).toBe(false);
    expect(updateBoardMemberSchema.safeParse({ honorifics: null }).success).toBe(true);

    const create = vi.fn().mockResolvedValue({});
    const update = vi.fn().mockResolvedValue({});
    const findUnique = vi.fn().mockResolvedValue({ id: 'member-id' });
    const service = new BoardMembersService({ boardMember: { create, update, findUnique } } as unknown as PrismaService);
    await service.create({ ...member, honorifics: 'Dr.' }, 'user-id');
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ honorifics: 'Dr.', createdBy: 'user-id' }) });
    await service.update('member-id', { honorifics: null });
    expect(update).toHaveBeenCalledWith({ where: { id: 'member-id' }, data: expect.objectContaining({ honorifics: null }) });
  });
});

describe('board member order', () => {
  it('updates positions and validates the complete list', async () => {
    const update = vi.fn().mockResolvedValue({});
    const tx = { boardMember: { findMany: vi.fn().mockResolvedValue([
      { id: 'a', sortOrder: 1 }, { id: 'b', sortOrder: 2 },
    ]), update } };
    const transaction = vi.fn(async (callback: (client: typeof tx) => Promise<void>) => callback(tx));
    const service = new BoardMembersService({ $transaction: transaction } as unknown as PrismaService);
    await service.reorder(['b', 'a']);
    expect(update.mock.calls.map(([argument]) => [argument.where.id, argument.data.sortOrder]))
      .toEqual([['b', 1], ['a', 2]]);
    await expect(service.reorder(['a'])).rejects.toBeInstanceOf(BadRequestException);
  });
});
