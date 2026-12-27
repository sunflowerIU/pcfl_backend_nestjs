import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { AdminAccessGuard } from './admin-access.guard.js';

@Module({
  imports: [ThrottlerModule.forRoot([{ ttl: 60_000, limit: 5 }]), JwtModule.registerAsync({
    inject: [ConfigService],
    useFactory: (config: ConfigService) => {
      const secret = config.get<string>('JWT_SECRET');
      if (!secret || secret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
      return { secret, signOptions: { expiresIn: '24h', algorithm: 'HS256' as const } };
    },
  })],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, AdminAccessGuard],
  exports: [JwtModule, JwtAuthGuard, AdminAccessGuard],
})
export class AuthModule {}
