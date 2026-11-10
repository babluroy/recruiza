import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { sendError } from '../utils/responseHandler';

export const authenticateToken = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const authHeader = req.headers.authorization;
  const token = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return sendError(res, 401, 'Access token is required');
  }

  try {
    const decoded = verifyToken(token);
    req.user = decoded;
    next();
  } catch (error) {
    return sendError(res, 403, 'Invalid or expired access token', error);
  }
};

export const authenticateInternalService = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  const configuredKey = process.env.INTERNAL_API_KEY;

  // If not configured in non-production, allow for ease of local testing
  if (!configuredKey && process.env.NODE_ENV !== 'production') {
    return next();
  }

  const apiKey = req.headers['x-internal-api-key'];
  if (!apiKey || apiKey !== configuredKey) {
    return sendError(res, 401, 'Unauthorized: Invalid or missing internal service API key');
  }

  next();
};
