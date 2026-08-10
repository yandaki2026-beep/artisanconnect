import { ErrorRequestHandler } from 'express';
import { Prisma } from '@prisma/client';
import { ZodError } from 'zod';
import { AppError } from '../errors';
import { logger } from '../utils/logger';

interface ErrorBody {
  message: string;
  code: string;
  details?: unknown;
  stack?: string;
}

export const errorHandler: ErrorRequestHandler = (err, req, res, _next) => {
  let statusCode = 500;
  let code = 'INTERNAL';
  let message = 'Internal Server Error';
  let details: unknown;

  if (err instanceof AppError) {
    statusCode = err.statusCode;
    code = err.code;
    message = err.message;
  } else if (err instanceof ZodError) {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Invalid request payload';
    details = err.flatten().fieldErrors;
  } else if (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    (err as { type?: string }).type === 'entity.too.large'
  ) {
    statusCode = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'Request body is too large';
  } else if (err instanceof SyntaxError && 'status' in err && err.status === 400) {
    statusCode = 400;
    code = 'BAD_JSON';
    message = 'Malformed JSON body';
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      statusCode = 409;
      code = 'CONFLICT';
      message = 'A record with the same unique value already exists';
      const target = err.meta?.target;
      details = Array.isArray(target) ? { uniqueFields: target } : undefined;
    } else {
      logger.error({ err, reqId: req.id }, 'Prisma error');
      message = 'Database error';
    }
  }

  if (statusCode >= 500) {
    logger.error({ err, reqId: req.id }, 'Unhandled error');
  }

  const body: ErrorBody = {
    message:
      statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Internal Server Error'
        : message,
    code,
  };
  if (details !== undefined) body.details = details;
  if (process.env.NODE_ENV !== 'production' && statusCode === 500) {
    body.stack = err.stack;
  }

  res.status(statusCode).json({ error: body });
};
