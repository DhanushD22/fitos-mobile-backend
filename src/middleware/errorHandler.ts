import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';

// Catches any error thrown in a route handler via next(err)
// Must be registered LAST in app.use() chain (4 params = error handler)
export const errorHandler = (
  err: Error,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('[ERROR]', err.message, err.stack);

  // Prisma unique constraint violation
  if (err.message.includes('Unique constraint')) {
    sendError(res, 'A record with that value already exists', 409);
    return;
  }

  sendError(res, err.message || 'Internal server error', 500);
};
