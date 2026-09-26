import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/responseHandler';
import { config } from '../config/env';

export const errorHandler = (
  err: any,
  _req: Request,
  res: Response,
  _next: NextFunction
): void => {
  console.error('[Error Middleware]:', err);

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  const errorDetails = config.isProduction ? undefined : err.stack;

  sendError(res, statusCode, message, errorDetails);
};
