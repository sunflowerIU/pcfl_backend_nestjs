import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import { validateMemberOrder } from '../common/member-order.js';
import type { CreateTeamMemberInput, UpdateTeamMemberInput } from './team-members.schemas.js';

@Injectable()
export class TeamMembersService {
  constructor(private readonly prisma: PrismaService) {}

  list(publishedOnly = false) {
    return this.prisma.teamMember.findMany({
      where: publishedOnly ? { isPublished: true } : undefined,
      orderBy: { displayOrder: 'asc' },
    });
  }
  async listPage(pagination: PaginationInput) {
    return Promise.all([
      this.prisma.teamMember.findMany({
        ...pageArgs(pagination),
        orderBy: [{ displayOrder: 'asc' as const }, { id: 'asc' as const }],
      }),
      this.prisma.teamMember.count(),
    ]);
  }
  async reorder(ids: string[]) {
    try {
      await this.prisma.$transaction(async (tx) => {
        const current = await tx.teamMember.findMany({ select: { id: true, displayOrder: true } });
        validateMemberOrder(ids, current.map((member) => member.id));
        if (current.some((member) => member.displayOrder <= 0)) {
          throw new ConflictException('Team member order cannot be updated');
        }
        // Reserve unused positive positions so swaps respect the existing CHECK and UNIQUE constraints.
        const taken = new Set(current.map((member) => member.displayOrder));
        const temporary: number[] = [];
        let candidate = 1;
        for (const id of ids) {
          while (taken.has(candidate)) candidate++;
          if (candidate > 2147483647) {
            throw new ConflictException('No temporary team member positions are available');
          }
          temporary.push(candidate);
          candidate++;
        }
        for (const [index, id] of ids.entries()) {
          await tx.teamMember.update({ where: { id }, data: { displayOrder: temporary[index] } });
        }
        for (const [index, id] of ids.entries()) {
          await tx.teamMember.update({ where: { id }, data: { displayOrder: index + 1, updatedAt: new Date() } });
        }
      }, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable, timeout: 30000 });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && (error.code === 'P2002' || error.code === 'P2034')) {
        throw new ConflictException('Team member order changed. Reload and try again');
      }
      throw error;
    }
    return { ids };
  }

  async create(body: CreateTeamMemberInput, userId: string) {
    try {
      return await this.prisma.teamMember.create({ data: {
        fullName: body.full_name, title: body.title, honorifics: body.honorifics, bio: body.bio,
        translations: (body.translations ?? {}) as Prisma.InputJsonValue,
        imageUrl: body.image_url, displayOrder: body.display_order,
        isPublished: body.is_published ?? true, createdBy: userId,
      } });
    } catch (error) {
      this.throwIfDisplayOrderTaken(error);
      throw error;
    }
  }

  async update(id: string, body: UpdateTeamMemberInput) {
    if (!(await this.prisma.teamMember.findUnique({ where: { id }, select: { id: true } }))) {
      throw new NotFoundException('Team member not found');
    }
    try {
      return await this.prisma.teamMember.update({ where: { id }, data: {
        fullName: body.full_name, title: body.title, honorifics: body.honorifics, bio: body.bio,
        translations: body.translations as Prisma.InputJsonValue | undefined,
        imageUrl: body.image_url, displayOrder: body.display_order,
        isPublished: body.is_published, updatedAt: new Date(),
      } });
    } catch (error) {
      this.throwIfDisplayOrderTaken(error);
      throw error;
    }
  }

  async remove(id: string) {
    if (!(await this.prisma.teamMember.findUnique({ where: { id }, select: { id: true } }))) {
      throw new NotFoundException('Team member not found');
    }
    await this.prisma.teamMember.delete({ where: { id } });
    return { message: 'Team member deleted' };
  }

  private throwIfDisplayOrderTaken(error: unknown): void {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
      throw new ConflictException('Display order is already assigned to another team member');
    }
  }
}
