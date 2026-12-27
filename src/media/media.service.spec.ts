import { describe, expect, it } from 'vitest';
import { validImageSignature } from './media.service.js';

describe('media signature validation', () => {
  it('rejects renamed non-image content', () => {
    expect(validImageSignature('image/png', Buffer.from('not an image'))).toBe(false);
    expect(validImageSignature('image/jpeg', Buffer.from('GIF89a'))).toBe(false);
  });
  it('accepts a PNG signature', () => {
    expect(validImageSignature('image/png', Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))).toBe(true);
  });
});
