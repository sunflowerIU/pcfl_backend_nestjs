import { Body, Controller, Get, HttpCode, Post, Req, Res, UseGuards } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Response } from 'express';
import { success } from '../common/response.js';
import { AuthService } from './auth.service.js';
import { changePasswordSchema, loginSchema, type ChangePasswordInput, type LoginInput } from './auth.schemas.js';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { publicUser, type AuthenticatedRequest } from './auth.types.js';

@Controller('api/auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  private cookieOptions() {
    return {
      httpOnly: true,
      secure: (process.env.PUBLIC_SITE_URL ?? '').startsWith('https://'),
      sameSite: 'strict' as const,
      path: '/',
      maxAge: 24 * 60 * 60 * 1000,
    };
  }

  @Post('login')
  @HttpCode(200)
  @UseGuards(ThrottlerGuard)
  async login(@Body({ schema: loginSchema }) body: LoginInput, @Res({ passthrough: true }) response: Response) {
    const { token, user } = await this.auth.login(body);
    response.cookie('auth_token', token, this.cookieOptions());
    return success({ user });
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) response: Response) {
    response.clearCookie('auth_token', this.cookieOptions());
    return success('Logged out successfully');
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() request: AuthenticatedRequest) {
    return success(publicUser(request.user));
  }

  @Post('refresh')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async refresh(@Req() request: AuthenticatedRequest, @Res({ passthrough: true }) response: Response) {
    response.cookie('auth_token', await this.auth.sign(request.user), this.cookieOptions());
    return success('Token refreshed');
  }


  @Post('change-password')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async changePassword(@Body({ schema: changePasswordSchema }) body: ChangePasswordInput, @Req() request: AuthenticatedRequest) {
    await this.auth.changePassword(request.user, body.current_password, body.new_password);
    return success('Password changed successfully');
  }
}
