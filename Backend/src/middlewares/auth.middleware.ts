import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';
import { sendError } from '../utils/responseHandler';
import { getOrgMember } from '../services/orgMember.service';
import { getUserOrgRole } from '../services/auth.service';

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

export const requireOrgContext = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!req.user || !req.user.userId) {
    return sendError(res, 401, 'Unauthorized: User is not authenticated');
  }

  // 1. Resolve requested orgId from header (X-Org-Id), query, or body
  const rawHeaderOrgId = req.headers['x-org-id'];
  const headerOrgId = rawHeaderOrgId ? parseInt(rawHeaderOrgId as string, 10) : undefined;
  const queryOrgId = req.query.orgId ? parseInt(req.query.orgId as string, 10) : undefined;
  const bodyOrgId = req.body?.orgId ? parseInt(req.body.orgId as string, 10) : undefined;

  const requestedOrgId =
    (headerOrgId && !isNaN(headerOrgId) ? headerOrgId : undefined) ??
    (queryOrgId && !isNaN(queryOrgId) ? queryOrgId : undefined) ??
    (bodyOrgId && !isNaN(bodyOrgId) ? bodyOrgId : undefined) ??
    (req.user.orgId ? req.user.orgId : undefined);

  if (requestedOrgId !== undefined) {
    // Verify membership in database to prevent tenant spoofing
    const membership = await getOrgMember(req.user.userId, requestedOrgId);
    if (!membership) {
      return sendError(
        res,
        403,
        'Forbidden: You do not belong to this organization or do not have access'
      );
    }

    req.orgId = membership.orgId;
    req.orgRole = membership.role;
    return next();
  }

  // If no org was explicitly passed or present in token, look up the user's primary/first organization
  const defaultMembership = await getUserOrgRole(req.user.userId);
  if (!defaultMembership) {
    return sendError(
      res,
      403,
      'Forbidden: You must belong to an organization to perform this action'
    );
  }

  req.orgId = defaultMembership.orgId;
  req.orgRole = defaultMembership.role;
  return next();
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
