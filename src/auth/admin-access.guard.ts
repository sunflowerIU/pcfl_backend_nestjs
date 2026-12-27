import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.types.js';

export function canAccessAdminRoute(
  user: Pick<AuthenticatedRequest['user'], 'role'>,
  _path: string,
  _method: string,
): boolean {
  return user.role === 'superadmin' || user.role === 'admin';
}

@Injectable()
export class AdminAccessGuard implements CanActivate {
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!canAccessAdminRoute(request.user, request.path, request.method)) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}
