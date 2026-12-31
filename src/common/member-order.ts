import { BadRequestException } from '@nestjs/common';
import { z } from 'zod';

export const memberOrderSchema = z.object({ ids: z.array(z.uuid()) });
export type MemberOrderInput = z.infer<typeof memberOrderSchema>;

export function validateMemberOrder(ids: string[], currentIds: string[]): void {
  const current = new Set(currentIds);
  if (ids.length !== currentIds.length || new Set(ids).size !== ids.length ||
      ids.some((id) => !current.has(id))) {
    throw new BadRequestException('Order must contain every current member exactly once');
  }
}
