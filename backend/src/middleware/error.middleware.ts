import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/AppError';
import { env } from '../config/env';

export const notFoundHandler = (req: Request, _res: Response, next: NextFunction): void => {
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));
};

export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...(err.details ? { errors: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      message: 'Validation failed',
      errors: err.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      })),
    });
    return;
  }

  // Mongoose duplicate key error
  if (typeof err === 'object' && err !== null && 'code' in err && (err as { code?: number }).code === 11000) {
    const keyVal = (err as { keyValue?: Record<string, unknown> }).keyValue;
    const field = keyVal ? Object.keys(keyVal)[0] : 'field';
    res.status(409).json({
      success: false,
      message: `An account or record with this ${field} already exists.`,
    });
    return;
  }

  // Mongoose validation error
  if (typeof err === 'object' && err !== null && 'name' in err && (err as { name?: string }).name === 'ValidationError') {
    res.status(400).json({
      success: false,
      message: (err as Error).message || 'Invalid data provided',
    });
    return;
  }

  // Mongoose CastError
  if (typeof err === 'object' && err !== null && 'name' in err && (err as { name?: string }).name === 'CastError') {
    res.status(400).json({
      success: false,
      message: 'Invalid identifier format.',
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  if (!env.isTest) {
    console.error('[ERROR]', err);
  }

  res.status(500).json({
    success: false,
    message: env.isProduction ? 'Something went wrong. Please try again later.' : message,
  });
};
