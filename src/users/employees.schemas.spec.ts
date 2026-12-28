import { describe, expect, it } from 'vitest';
import { createEmployeeSchema, resetPasswordSchema } from './employees.schemas.js';

describe('employee password validation', () => {
  it('accepts eight plain characters and rejects seven when creating a user', () => {
    const employee = { email: 'user@example.com', full_name: 'User', role: 'admin', password: 'abcdefgh' };

    expect(createEmployeeSchema.safeParse(employee).success).toBe(true);
    expect(createEmployeeSchema.safeParse({ ...employee, password: 'abcdefg' }).success).toBe(false);
  });

  it('accepts eight plain characters and rejects seven when resetting a password', () => {
    expect(resetPasswordSchema.safeParse({ new_password: 'abcdefgh' }).success).toBe(true);
    expect(resetPasswordSchema.safeParse({ new_password: 'abcdefg' }).success).toBe(false);
  });
});
