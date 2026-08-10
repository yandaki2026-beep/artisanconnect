import rateLimit from 'express-rate-limit';
import { env } from '../config/env';

// In test environments the per-endpoint limits are relaxed so the suite can
// exercise real behaviour without tripping brute-force protections.
const L = env.NODE_ENV === 'test' ? 100000 : undefined;

const commonOptions = {
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: {
      message: 'Too many requests, please try again later.',
      code: 'RATE_LIMITED',
    },
  },
};

export const loginLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: L ?? 10,
});

export const registerLimiter = rateLimit({
  ...commonOptions,
  windowMs: 60 * 60 * 1000,
  limit: L ?? 10,
});

export const refreshLimiter = rateLimit({
  ...commonOptions,
  windowMs: 60 * 1000,
  limit: L ?? 60,
});

export const passwordLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: L ?? 5,
});

// General throttle for the API surface (auth endpoints use tighter limiters).
// Coarse baseline only — static media serving and heavy browsing stay under it,
// while abusive traffic is still blocked.
export const apiLimiter = rateLimit({
  ...commonOptions,
  windowMs: 15 * 60 * 1000,
  limit: L ?? 1000,
});

export const isTrustProxy = env.NODE_ENV === 'production';