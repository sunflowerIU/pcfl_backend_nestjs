import { describe, expect, it } from 'vitest';
import type { User } from '../generated/prisma/client.js';
import { canAccessAdminRoute } from './admin-access.guard.js';

describe('admin route access', () => {
  const routes = [
    ['/api/admin/team_members', 'GET'],
    ['/api/admin/board_members', 'POST'],
    ['/api/admin/qr', 'PUT'],
    ['/api/admin/employees/123', 'DELETE'],
    ['/api/admin/employees/123/role', 'PATCH'],
    ['/api/admin/imagekit/team-member/auth', 'POST'],
  ];

  it.each(['superadmin', 'admin'] as const)('grants %s all admin routes', (role) => {
    for (const [path, method] of routes) {
      expect(canAccessAdminRoute({ role } as User, path, method)).toBe(true);
    }
  });

  it('rejects roles outside the current two-role model', () => {
    expect(canAccessAdminRoute({ role: 'viewer' } as User, routes[0][0], 'GET')).toBe(false);
  });
});
