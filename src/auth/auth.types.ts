import type { Request } from 'express';
import type { User } from '../generated/prisma/client.js';

export type AuthenticatedRequest = Request & { user: User };

export function publicUser(user: User) {
  const { passwordHash: _passwordHash, updatedAt: _updatedAt, ...publicFields } = user;
  return publicFields;
}
