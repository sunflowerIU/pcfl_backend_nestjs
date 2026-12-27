import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { hash } from 'bcryptjs';
import { Prisma } from '../generated/prisma/client.js';
import type { User } from '../generated/prisma/client.js';
import { publicUser } from '../auth/auth.types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { pageArgs, type PaginationInput } from '../common/pagination.js';
import type { CreateEmployeeInput, ResetPasswordInput, UpdateEmployeeInput, UpdateRoleInput } from './employees.schemas.js';

@Injectable()
export class EmployeesService {
  constructor(private readonly prisma: PrismaService) {}
  async list() {
    return (await this.prisma.user.findMany({ orderBy: { createdAt: 'desc' } })).map(publicUser);
  }
  async listPage(pagination: PaginationInput) {
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({ ...pageArgs(pagination), orderBy: [{ createdAt: 'desc' }, { id: 'asc' }] }),
      this.prisma.user.count(),
    ]);
    return [users.map(publicUser), total] as const;
  }
  async get(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) throw new NotFoundException('Employee not found');
    return publicUser(user);
  }
  async publicList() {
    const users = await this.prisma.user.findMany({
      where: { isActive: true, role: 'admin' },
      orderBy: { createdAt: 'desc' },
      select: { id: true, fullName: true, fullNameNe: true, title: true, titleNe: true, avatarUrl: true },
    });
    return users.map((user) => ({ ...user, title: user.title ?? '' }));
  }
  async create(body: CreateEmployeeInput) {
    if (Buffer.byteLength(body.password) > 72) throw new BadRequestException('Password must be at most 72 bytes');
    try {
      const user = await this.prisma.user.create({ data: {
        email: body.email.toLowerCase(), passwordHash: await hash(body.password, 12),
        fullName: body.full_name, fullNameNe: body.full_name_ne,
        title: body.title, titleNe: body.title_ne, role: 'admin',
      } });
      return publicUser(user);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }
  }
  async update(id: string, body: UpdateEmployeeInput, caller: User) {
    const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) {
      throw new NotFoundException('Employee not found');
    }
    this.protectCreator(target, caller);
    if (target.role === 'superadmin' && body.is_active === false) {
      throw new ForbiddenException('Cannot deactivate the super admin');
    }
    try {
      return publicUser(await this.prisma.user.update({ where: { id }, data: {
        email: body.email?.toLowerCase(), fullName: body.full_name,
        fullNameNe: body.full_name_ne, title: body.title, titleNe: body.title_ne,
        isActive: body.is_active, avatarUrl: body.avatar_url, updatedAt: new Date(),
      } }));
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException('Email already exists');
      }
      throw error;
    }
  }
  async remove(id: string, caller: User) {
    if (caller.id === id) throw new BadRequestException('Cannot delete your own account');
    const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) {
      throw new NotFoundException('Employee not found');
    }
    if (target.role === 'superadmin') throw new ForbiddenException('Cannot delete the super admin');
    await this.prisma.user.delete({ where: { id } });
    return { message: 'Employee deleted' };
  }
  async updateRole(id: string, body: UpdateRoleInput, caller: User) {
    const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) {
      throw new NotFoundException('Employee not found');
    }
    this.protectCreator(target, caller);
    if (target.role === 'superadmin') throw new ForbiddenException('Cannot change the super admin role');
    return publicUser(await this.prisma.user.update({ where: { id }, data: {
      role: body.role,
      updatedAt: new Date(),
    } }));
  }
  async resetPassword(id: string, body: ResetPasswordInput, caller: User) {
    if (Buffer.byteLength(body.new_password) > 72) throw new BadRequestException('Password must be at most 72 bytes');
    const target = await this.prisma.user.findUnique({ where: { id }, select: { id: true, role: true } });
    if (!target) {
      throw new NotFoundException('Employee not found');
    }
    this.protectCreator(target, caller);
    await this.prisma.user.update({ where: { id }, data: {
      passwordHash: await hash(body.new_password, 12), updatedAt: new Date(),
    } });
    return { message: 'Password reset successfully' };
  }

  private protectCreator(target: Pick<User, 'role'>, caller: User) {
    if (target.role === 'superadmin' && caller.role !== 'superadmin') {
      throw new ForbiddenException('Only super admin can modify the creator account');
    }
  }
}
