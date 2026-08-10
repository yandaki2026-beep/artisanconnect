import pino from 'pino';
import { env } from '../config/env';

const prettyTransport =
  env.NODE_ENV === 'development'
    ? {
        target: require.resolve('pino-pretty'),
        options: { colorize: true },
      }
    : undefined;

export const logger = pino({
  level: env.NODE_ENV === 'production' ? 'info' : 'debug',
  // Never write credentials, tokens or cookies to logs (SEC-LOG-001).
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      'req.headers["set-cookie"]',
      'res.headers["set-cookie"]',
      '*.password',
      '*.passwordHash',
      '*.accessToken',
      '*.refreshToken',
      '*.token',
      '*.secret',
    ],
    censor: '[REDACTED]',
  },
  transport: prettyTransport,
});