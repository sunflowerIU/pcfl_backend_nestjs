import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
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
