import { afterEach, describe, expect, it, vi } from 'vitest';
import { compare, hash } from 'bcryptjs';
import type { JwtService } from '@nestjs/jwt';
import type { PrismaService } from '../prisma/prisma.service.js';
import type { User } from '../generated/prisma/client.js';
import { AuthService } from './auth.service.js';

const originalEmail = process.env.BOOTSTRAP_ADMIN_EMAIL;
const originalPassword = process.env.BOOTSTRAP_ADMIN_PASSWORD;
afterEach(() => {
  if (originalEmail === undefined) delete process.env.BOOTSTRAP_ADMIN_EMAIL;
  else process.env.BOOTSTRAP_ADMIN_EMAIL = originalEmail;
  if (originalPassword === undefined) delete process.env.BOOTSTRAP_ADMIN_PASSWORD;
  else process.env.BOOTSTRAP_ADMIN_PASSWORD = originalPassword;
});

describe('admin credentials', () => {
  it('creates the requested bootstrap account once without replacing an existing account', async () => {
    process.env.BOOTSTRAP_ADMIN_EMAIL = 'admin@pcfl.com';
    process.env.BOOTSTRAP_ADMIN_PASSWORD = 'Pcfl@1234#';
    const create = vi.fn();
    const prisma = { user: {
      count: vi.fn().mockResolvedValue(0),
      findUnique: vi.fn().mockResolvedValue(null),
      create,
    } } as unknown as PrismaService;
    const service = new AuthService(prisma, {} as JwtService);
    await service.onApplicationBootstrap();
    const data = create.mock.calls[0][0].data;
    expect(data.email).toBe('admin@pcfl.com');
    expect(data.role).toBe('superadmin');
    expect(await compare('Pcfl@1234#', data.passwordHash)).toBe(true);
  });

  it('changes a signed-in user password only with the current password', async () => {
    const oldHash = await hash('old-password-123', 4);
    const update = vi.fn();
    const prisma = { user: {
      findUniqueOrThrow: vi.fn().mockResolvedValue({ id: 'user-id', passwordHash: oldHash }),
      update,
    } } as unknown as PrismaService;
    const service = new AuthService(prisma, {} as JwtService);
    const user = { id: 'user-id' } as User;
    await expect(service.changePassword(user, 'wrong-password', 'new-password-123')).rejects.toThrow('Current password is incorrect');
    expect(update).not.toHaveBeenCalled();
    await service.changePassword(user, 'old-password-123', 'new-password-123');
    expect(await compare('new-password-123', update.mock.calls[0][0].data.passwordHash)).toBe(true);
  });
});
