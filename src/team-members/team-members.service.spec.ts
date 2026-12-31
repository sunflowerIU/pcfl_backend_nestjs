import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { Prisma } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { createTeamMemberSchema, updateTeamMemberSchema } from './team-members.schemas.js';
import { TeamMembersService } from './team-members.service.js';

const prismaError = () => new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
  code: 'P2002', clientVersion: '7.10.1', meta: { target: ['display_order'] },
});

describe('team members', () => {
  it('requires a positive display order when creating a member', () => {
    expect(createTeamMemberSchema.safeParse({ full_name: 'A', title: 'B' }).success).toBe(false);
    expect(createTeamMemberSchema.safeParse({ full_name: 'A', title: 'B', display_order: 0 }).success).toBe(false);
    expect(createTeamMemberSchema.safeParse({ full_name: 'A', title: 'B', display_order: 2147483648 }).success).toBe(false);
    expect(createTeamMemberSchema.safeParse({ full_name: 'A', title: 'B', display_order: 1 }).success).toBe(true);
  });

  it('lists published members in ascending display order', async () => {
    const findMany = vi.fn().mockResolvedValue([]);
    const service = new TeamMembersService({ teamMember: { findMany } } as unknown as PrismaService);
    await service.list(true);
    expect(findMany).toHaveBeenCalledWith({ where: { isPublished: true }, orderBy: { displayOrder: 'asc' } });
  });

  it('validates and saves optional honorifics', async () => {
    const member = { full_name: 'A', title: 'B', display_order: 1 };
    expect(createTeamMemberSchema.safeParse({ ...member, honorifics: 'Dr.' }).success).toBe(true);
    expect(createTeamMemberSchema.safeParse({ ...member, honorifics: null }).success).toBe(true);
    expect(createTeamMemberSchema.safeParse({ ...member, honorifics: 'x'.repeat(13) }).success).toBe(false);
    expect(updateTeamMemberSchema.safeParse({ honorifics: null }).success).toBe(true);

    const create = vi.fn().mockResolvedValue({});
    const update = vi.fn().mockResolvedValue({});
    const findUnique = vi.fn().mockResolvedValue({ id: 'member-id' });
    const service = new TeamMembersService({ teamMember: { create, update, findUnique } } as unknown as PrismaService);
    await service.create({ ...member, honorifics: 'Dr.' }, 'user-id');
    expect(create).toHaveBeenCalledWith({ data: expect.objectContaining({ honorifics: 'Dr.', createdBy: 'user-id' }) });
    await service.update('member-id', { honorifics: null });
    expect(update).toHaveBeenCalledWith({ where: { id: 'member-id' }, data: expect.objectContaining({ honorifics: null }) });
  });

  it('rejects duplicate display orders on create and update', async () => {
    const create = vi.fn().mockRejectedValue(prismaError());
    const update = vi.fn().mockRejectedValue(prismaError());
    const findUnique = vi.fn().mockResolvedValue({ id: 'member-id' });
    const service = new TeamMembersService({ teamMember: { create, update, findUnique } } as unknown as PrismaService);
    await expect(service.create({ full_name: 'A', title: 'B', display_order: 1 }, 'user-id'))
      .rejects.toBeInstanceOf(ConflictException);
    await expect(service.update('member-id', { display_order: 1 }))
      .rejects.toBeInstanceOf(ConflictException);
  });

  it('reports a missing member on update', async () => {
    const findUnique = vi.fn().mockResolvedValue(null);
    const service = new TeamMembersService({ teamMember: { findUnique } } as unknown as PrismaService);
    await expect(service.update('missing-id', { display_order: 2 })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('reorders unique positions through temporary values in one transaction', async () => {
    const update = vi.fn().mockResolvedValue({});
    const tx = { teamMember: { findMany: vi.fn().mockResolvedValue([
      { id: 'a', displayOrder: 1 }, { id: 'b', displayOrder: 2 },
    ]), update } };
    const transaction = vi.fn(async (callback: (client: typeof tx) => Promise<void>) => callback(tx));
    const service = new TeamMembersService({ $transaction: transaction } as unknown as PrismaService);
    await service.reorder(['b', 'a']);
    expect(update.mock.calls.map(([argument]) => [argument.where.id, argument.data.displayOrder]))
      .toEqual([['b', 3], ['a', 4], ['b', 1], ['a', 2]]);
    expect(transaction).toHaveBeenCalledOnce();
  });

  it('rejects incomplete or duplicate order lists', async () => {
    const tx = { teamMember: { findMany: vi.fn().mockResolvedValue([
      { id: 'a', displayOrder: 1 }, { id: 'b', displayOrder: 2 },
    ]), update: vi.fn() } };
    const transaction = vi.fn(async (callback: (client: typeof tx) => Promise<void>) => callback(tx));
    const service = new TeamMembersService({ $transaction: transaction } as unknown as PrismaService);
    await expect(service.reorder(['a'])).rejects.toBeInstanceOf(BadRequestException);
    await expect(service.reorder(['a', 'a'])).rejects.toBeInstanceOf(BadRequestException);
    expect(tx.teamMember.update).not.toHaveBeenCalled();
  });
});
