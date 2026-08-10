import { describe, it, expect } from 'vitest';
import { assertReviewPayload } from '../services/review.service';
import { AppError } from '../errors';

function expectAppError(fn: () => void, code: string): void {
  try {
    fn();
    expect.unreachable('Expected AppError to be thrown');
  } catch (err) {
    expect(err).toBeInstanceOf(AppError);
    expect((err as AppError).code).toBe(code);
  }
}

describe('review payload validation (RULE-REV-004)', () => {
  it('accepts an integer rating between 1 and 5 with a long enough comment', () => {
    expect(() => assertReviewPayload({ rating: 5, comment: 'Excellent work, very professional.' })).not.toThrow();
  });

  it('rejects ratings outside 1..5', () => {
    expectAppError(() => assertReviewPayload({ rating: 0, comment: 'a'.repeat(20) }), 'INVALID_RATING');
    expectAppError(() => assertReviewPayload({ rating: 6, comment: 'a'.repeat(20) }), 'INVALID_RATING');
  });

  it('rejects fractional ratings', () => {
    expectAppError(() => assertReviewPayload({ rating: 4.5, comment: 'a'.repeat(20) }), 'INVALID_RATING');
  });

  it('rejects comments shorter than 10 characters (after trim)', () => {
    expectAppError(() => assertReviewPayload({ rating: 4, comment: '  short  ' }), 'INVALID_RATING');
  });

  it('rejects comments longer than 2000 characters', () => {
    expectAppError(() => assertReviewPayload({ rating: 4, comment: 'x'.repeat(2001) }), 'INVALID_RATING');
  });

  it('accepts exactly the boundaries', () => {
    expect(() => assertReviewPayload({ rating: 1, comment: 'a'.repeat(10) })).not.toThrow();
    expect(() => assertReviewPayload({ rating: 5, comment: 'a'.repeat(2000) })).not.toThrow();
  });
});