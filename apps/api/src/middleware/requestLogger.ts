import pinoHttp from 'pino-http';
import { logger } from '../utils/logger';
import { randomUUID } from 'crypto';
import type { RequestHandler } from 'express';

const pinoMiddleware = pinoHttp({
  logger,
  genReqId: function (req) {
    return (req.headers['x-correlation-id'] as string) || randomUUID();
  },
  customLogLevel: function (req, res, err) {
    if (err || res.statusCode >= 500) return 'error';
    if (res.statusCode >= 400) return 'warn';
    return 'info';
  },
});

// Adds request logging with a correlation id (user-supplied via
// x-correlation-id or generated) and echoes it back as x-request-id so
// clients can match responses to log lines (SEC-LOG-002).
export const requestLogger: RequestHandler = (req, res, next) => {
  const id = (req.headers['x-correlation-id'] as string) || randomUUID();
  res.setHeader('x-request-id', id);
  pinoMiddleware(req, res, next);
};