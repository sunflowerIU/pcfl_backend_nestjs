import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import { validateMemberOrder } from '../common/member-order.js';
import type { CreateBoardMemberInput, UpdateBoardMemberInput } from './board-members.schemas.js';

@Injectable()
export class BoardMembersService {
  constructor(private readonly prisma: PrismaService) {}
  list(publishedOnly = false) {
    return this.prisma.boardMember.findMany({
      where: publishedOnly ? { isPublished: true } : undefined,
      orderBy: [{ sortOrder: 'asc' }, { createdAt: 'asc' }],
    });
  }
  async listPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.boardMember.findMany({
        ...pageArgs(pagination),
        orderBy: [{ sortOrder: 'asc' as const }, { createdAt: 'asc' as const }, { id: 'asc' as const }],
      }),
      this.prisma.boardMember.count(),
    ]);
  }
  async reorder(ids: string[]) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const current = await tx.boardMember.findMany({ select: { id: true, sortOrder: true } });
        validateMemberOrder(ids, current.map((member) => member.id));
        const orders = new Map(current.map((member) => [member.id, member.sortOrder]));
        for (const [index, id] of ids.entries()) {
          if (orders.get(id) !== index + 1) {
            await tx.boardMember.update({ where: { id }, data: { sortOrder: index + 1, updatedAt: new Date() } });
          }
        }
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2034') {
        throw new ConflictException('Board member order changed. Reload and try again');
      }
      throw error;
    }
    return { ids };
  }
  create(body: CreateBoardMemberInput, userId: string) {
    return this.prisma.boardMember.create({ data: {
      fullName: body.full_name, title: body.title, honorifics: body.honorifics, bio: body.bio,
      translations: (body.translations ?? {}) as Prisma.InputJsonValue,
      imageUrl: body.image_url, sortOrder: body.sort_order ?? 0,
      isPublished: body.is_published ?? true, createdBy: userId,
    } });
  }
  async update(id: string, body: UpdateBoardMemberInput) {
    if (!(await this.prisma.boardMember.findUnique({ where: { id }, select: { id: true } }))) {
      throw new NotFoundException('Board member not found');
    }
    return this.prisma.boardMember.update({ where: { id }, data: {
      fullName: body.full_name, title: body.title, honorifics: body.honorifics, bio: body.bio,
      translations: body.translations as Prisma.InputJsonValue | undefined,
      imageUrl: body.image_url, sortOrder: body.sort_order,
      isPublished: body.is_published, updatedAt: new Date(),
    } });
  }
  async remove(id: string) {
    if (!(await this.prisma.boardMember.findUnique({ where: { id }, select: { id: true } }))) {
      throw new NotFoundException('Board member not found');
    }
    await this.prisma.boardMember.delete({ where: { id } });
    return { message: 'Board member deleted' };
  }
}
