import { Request, Response } from 'express';
import { sendError } from '../utils/responseHandler';

export const notFoundHandler = (req: Request, res: Response): void => {
  sendError(res, 404, `Route not found: ${req.method} ${req.originalUrl}`);
};
