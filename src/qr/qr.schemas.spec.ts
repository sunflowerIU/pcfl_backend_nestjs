import { describe, expect, it } from 'vitest';
import { updateQrSchema } from './qr.schemas.js';

describe('QR target validation', () => {
  it('only accepts HTTP and HTTPS URLs', () => {
    expect(updateQrSchema.safeParse({ new_target_url: 'https://example.com' }).success).toBe(true);
    expect(updateQrSchema.safeParse({ new_target_url: 'javascript:alert(1)' }).success).toBe(false);
    expect(updateQrSchema.safeParse({ new_target_url: 'ftp://example.com' }).success).toBe(false);
  });
});
