import { describe, it, expect } from 'vitest';
import { generateRandomToken, hashToken, hashRefreshToken } from '../utils/crypto';

describe('generateRandomToken', () => {
  it('returns a hex string of the requested byte length', () => {
    expect(generateRandomToken(48)).toMatch(/^[0-9a-f]{96}$/);
    expect(generateRandomToken(16)).toMatch(/^[0-9a-f]{32}$/);
  });

  it('is effectively unique across calls', () => {
    const a = generateRandomToken(48);
    const b = generateRandomToken(48);
    expect(a).not.toBe(b);
  });
});

describe('hashToken', () => {
  it('produces a deterministic sha256 hex digest', () => {
    const h1 = hashToken('abc');
    const h2 = hashToken('abc');
    expect(h1).toBe(h2);
    expect(h1).toMatch(/^[0-9a-f]{64}$/);
  });

  it('differs for different inputs', () => {
    expect(hashToken('abc')).not.toBe(hashToken('abd'));
  });
});

describe('hashRefreshToken', () => {
  it('is the same sha256 helper used for refresh-token storage', () => {
    expect(hashRefreshToken('token')).toBe(hashToken('token'));
  });
});