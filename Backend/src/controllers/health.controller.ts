import { Request, Response } from 'express';
import { sendSuccess } from '../utils/responseHandler';

export const getHealthStatus = (_req: Request, res: Response): void => {
  const healthData = {
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
    status: 'UP',
  };
  sendSuccess(res, 200, 'Server is healthy and running', healthData);
};
