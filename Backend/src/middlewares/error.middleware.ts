import { Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { sendError } from '../utils/responseHandler';
import { config } from '../config/env';

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  _next: NextFunction
): void => {
  // Gracefully handle client connection aborts/cancellations
  if (err.message === 'Request aborted' || req.destroyed || res.headersSent) {
    return;
  }

  console.error('[Error Middleware]:', err);

  // Handle multer file upload errors
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      sendError(res, 413, 'File too large. Maximum size is 10MB.');
      return;
    }
    sendError(res, 400, err.message);
    return;
  }

  // Handle file type validation errors from multer fileFilter
  if (err.message?.includes('Invalid file type')) {
    sendError(res, 400, err.message);
    return;
  }

  const statusCode = err.statusCode || err.status || 500;
  const message = err.message || 'Internal Server Error';
  const errorDetails = config.isProduction ? undefined : err.stack;

  sendError(res, statusCode, message, errorDetails);
};
