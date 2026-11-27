import { Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { config } from '../config/env';
import { verifyToken } from '../utils/jwt';

/**
 * Constant-time string comparison using SHA-256 digests.
 * Prevents timing side-channel attacks by ensuring fixed 32-byte buffer comparisons.
 */
function safeEqual(a: string, b: string): boolean {
  if (!a && !b) return true;
  if (!a || !b) return false;
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

/**
 * Middleware to protect Bull Board UI and API routes (/admin/queues).
 * Supports:
 * 1. HTTP Basic Authentication (standard for browser access to the dashboard)
 * 2. Bearer Token (via Authorization: Bearer <jwt> or ?token= query)
 * 3. Internal Service API Key (via X-Internal-Api-Key header or ?apiKey= query)
 */
export const bullBoardAuth = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  // Safeguard: In production, reject access if password is not configured
  if (
    config.isProduction &&
    (!config.bullBoard.password || config.bullBoard.password.trim() === '')
  ) {
    return res
      .status(403)
      .send('Forbidden: Bull Board is disabled in production until BULL_BOARD_PASSWORD is configured.');
  }

  // 1. Check HTTP Basic Authentication
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Basic ')) {
    const base64Credentials = authHeader.slice(6).trim();
    try {
      const decoded = Buffer.from(base64Credentials, 'base64').toString('utf-8');
      const colonIndex = decoded.indexOf(':');
      if (colonIndex !== -1) {
        const username = decoded.slice(0, colonIndex);
        const password = decoded.slice(colonIndex + 1);

        const expectedUser = config.bullBoard.username || 'admin';
        const expectedPass = config.bullBoard.password || 'admin123';

        if (safeEqual(username, expectedUser) && safeEqual(password, expectedPass)) {
          return next();
        }
      }
    } catch {
      // Continue to try other auth mechanisms or trigger challenge
    }
  }

  // 2. Check Bearer Token (Authorization: Bearer <jwt> or query token)
  const bearerToken =
    (authHeader && authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : null) ||
    (typeof req.query.token === 'string' ? req.query.token : null);

  if (bearerToken) {
    try {
      const decoded = verifyToken(bearerToken);
      if (decoded && decoded.userId) {
        req.user = decoded;
        return next();
      }
    } catch {
      // Invalid token, fall through to reject
    }
  }

  // 3. Check Internal API Key (header X-Internal-Api-Key or query apiKey)
  const internalApiKey =
    (typeof req.headers['x-internal-api-key'] === 'string'
      ? req.headers['x-internal-api-key']
      : null) ||
    (typeof req.query.apiKey === 'string' ? req.query.apiKey : null);

  if (internalApiKey && config.internalApiKey && safeEqual(internalApiKey, config.internalApiKey)) {
    return next();
  }

  // If none passed or verified, prompt for HTTP Basic Auth
  res.setHeader('WWW-Authenticate', 'Basic realm="Bull Board Admin", charset="UTF-8"');
  return res
    .status(401)
    .send('Unauthorized: Bull Board access requires valid administrator credentials.');
};
