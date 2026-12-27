import { z } from 'zod';

const role = z.literal('admin');
export const createEmployeeSchema = z.object({
  email: z.email(),
  password: z.string().min(12).max(72),
  full_name: z.string().min(1).max(255),
  full_name_ne: z.string().optional(),
  title: z.string().max(255).optional(),
  title_ne: z.string().optional(),
  role,
});
export const updateEmployeeSchema = z.object({
  email: z.email().optional(),
  full_name: z.string().min(1).max(255).optional(),
  full_name_ne: z.string().optional(),
  title: z.string().max(255).optional(),
  title_ne: z.string().optional(),
  is_active: z.boolean().optional(),
  avatar_url: z.string().optional(),
});
export const updateRoleSchema = z.object({ role });
export const resetPasswordSchema = z.object({ new_password: z.string().min(12).max(72) });
export type CreateEmployeeInput = z.infer<typeof createEmployeeSchema>;
export type UpdateEmployeeInput = z.infer<typeof updateEmployeeSchema>;
export type UpdateRoleInput = z.infer<typeof updateRoleSchema>;
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
