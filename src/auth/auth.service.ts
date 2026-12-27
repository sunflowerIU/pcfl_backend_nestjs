import {
  BadRequestException,
  Injectable,
  OnApplicationBootstrap,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { compare, hash } from 'bcryptjs';
import { PrismaService } from '../prisma/prisma.service.js';
import { publicUser } from './auth.types.js';
import type { LoginInput } from './auth.schemas.js';
import type { User } from '../generated/prisma/client.js';

@Injectable()
export class AuthService implements OnApplicationBootstrap {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async onApplicationBootstrap() {
    if (
      await this.prisma.user.count({
        where: { role: 'superadmin', isActive: true },
      })
    )
      return;
    const email = process.env.BOOTSTRAP_ADMIN_EMAIL?.trim().toLowerCase();
    const password = process.env.BOOTSTRAP_ADMIN_PASSWORD;
    if (
      !email ||
      !password ||
      Buffer.byteLength(password) < 10 ||
      Buffer.byteLength(password) > 72
    ) {
      throw new Error(
        'No active superadmin: set BOOTSTRAP_ADMIN_EMAIL and a 10–72 byte BOOTSTRAP_ADMIN_PASSWORD',
      );
    }
    const existing = await this.prisma.user.findUnique({ where: { email } });
    if (existing) {
      throw new Error('Bootstrap admin email already belongs to an existing account');
    }
    await this.prisma.user.create({ data: {
      email,
      passwordHash: await hash(password, 12),
      fullName: process.env.BOOTSTRAP_ADMIN_NAME || 'System Administrator',
      role: 'superadmin',
    } });
  }

  async login(input: LoginInput) {
    const user = await this.prisma.user.findUnique({
      where: { email: input.email.toLowerCase() },
    });
    if (
      !user?.isActive ||
      !(await compare(input.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Incorrect email or password');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { lastLogin: new Date() },
    });
    return { token: await this.sign(user), user: publicUser(user) };
  }

  async changePassword(user: User, currentPassword: string, newPassword: string) {
    if (Buffer.byteLength(newPassword) > 72) {
      throw new BadRequestException('New password must be at most 72 bytes');
    }
    const current = await this.prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    if (!(await compare(currentPassword, current.passwordHash))) {
      throw new UnauthorizedException('Current password is incorrect');
    }
    await this.prisma.user.update({
      where: { id: user.id },
      data: { passwordHash: await hash(newPassword, 12), updatedAt: new Date() },
    });
  }

  sign(user: User) {
    return this.jwt.signAsync({
      sub: user.id,
    });
  }
}
