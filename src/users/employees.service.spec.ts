import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { User } from '../generated/prisma/client.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { createEmployeeSchema, updateRoleSchema } from './employees.schemas.js';
import { EmployeesService } from './employees.service.js';

const caller = (role: User['role']) => ({ id: 'caller', role }) as User;

describe('two-role employee management', () => {
  it('accepts admin accounts and rejects legacy or creator roles in requests', () => {
    const input = { email: 'a@example.com', password: 'long-password', full_name: 'A', role: 'admin' };
    expect(createEmployeeSchema.safeParse(input).success).toBe(true);
    for (const role of ['superadmin', 'editor', 'viewer']) {
      expect(createEmployeeSchema.safeParse({ ...input, role }).success).toBe(false);
      expect(updateRoleSchema.safeParse({ role }).success).toBe(false);
    }
  });

  it('lets admins manage other admins', async () => {
    const findUnique = vi.fn().mockResolvedValue({ id: 'target', role: 'admin' });
    const update = vi.fn().mockResolvedValue({ id: 'target', role: 'admin' });
    const service = new EmployeesService({ user: { findUnique, update } } as unknown as PrismaService);
    await service.update('target', { full_name: 'Updated' }, caller('admin'));
    await service.updateRole('target', { role: 'admin' }, caller('admin'));
    expect(update).toHaveBeenCalledTimes(2);
  });

  it('deletes an admin without changing content', async () => {
    const findUnique = vi.fn().mockResolvedValue({ id: 'target', role: 'admin' });
    const remove = vi.fn().mockResolvedValue({ id: 'target' });
    const service = new EmployeesService({ user: { findUnique, delete: remove } } as unknown as PrismaService);
    await expect(service.remove('target', caller('admin'))).resolves.toEqual({ message: 'Employee deleted' });
    expect(remove).toHaveBeenCalledWith({ where: { id: 'target' } });
  });

  it('protects the creator account from admin changes', async () => {
    const findUnique = vi.fn().mockResolvedValue({ id: 'creator', role: 'superadmin' });
    const update = vi.fn();
    const remove = vi.fn();
    const service = new EmployeesService({ user: { findUnique, update, delete: remove } } as unknown as PrismaService);
    await expect(service.update('creator', { full_name: 'Changed' }, caller('admin'))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.resetPassword('creator', { new_password: 'another-password' }, caller('admin'))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.updateRole('creator', { role: 'admin' }, caller('superadmin'))).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.remove('creator', caller('superadmin'))).rejects.toBeInstanceOf(ForbiddenException);
    expect(update).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
  });
});
