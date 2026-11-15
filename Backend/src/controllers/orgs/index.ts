import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  createOrg as createOrgService,
  getOrgCount as getOrgCountService,
  getAllOrgs as getAllOrgsService,
  getOrgById as getOrgByIdService,
  updateOrg as updateOrgService,
  deleteOrg as deleteOrgService,
} from '../../services/org.service';
import { generateToken } from '../../utils/jwt';
import { findUserById } from '../../services/auth.service';
import { getOrgMember, isOrgAdmin } from '../../services/orgMember.service';
import { createOrgSchema, updateOrgSchema } from '../../validations/org.validations';

const MAX_ORGS_PER_ACCOUNT = 10;

export const createOrg = async (req: Request, res: Response) => {
  try {
    const userPayload = req.user;
    if (!userPayload?.userId) {
      return sendError(res, 401, 'Unauthorized');
    }
    const userId = userPayload.userId;

    const parseResult = createOrgSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const currentOrgCount = await getOrgCountService(userId);
    if (currentOrgCount >= MAX_ORGS_PER_ACCOUNT) {
      return sendError(
        res,
        400,
        `Organization creation limit reached. Maximum ${MAX_ORGS_PER_ACCOUNT} organizations allowed per account.`
      );
    }

    const org = await createOrgService(parseResult.data, userId);

    // Re-issue token with orgId and owner role
    const user = await findUserById(userId);
    const token = generateToken({
      userId,
      email: user?.email || userPayload.email,
      authProvider: user?.authProvider || userPayload.authProvider || 'local',
      role: 'owner',
      orgId: org.id,
    });

    res.setHeader('Authorization', `Bearer ${token}`);

    return sendSuccess(res, 201, 'Organization created successfully', {
      ...org,
      org,
      token,
    });
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to create organization', error);
  }
};

export const getAllOrgs = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const userRole = req.user?.role;
    const orgs = await getAllOrgsService(userId, userRole);
    return sendSuccess(res, 200, 'Organizations retrieved successfully', orgs);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve organizations', error);
  }
};

export const getOrgById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid organization ID');
    }
    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const membership = await getOrgMember(userId, id);
    if (!membership) {
      return sendError(res, 403, 'Forbidden: You are not authorized to view this organization');
    }

    const org = await getOrgByIdService(id);
    if (!org) {
      return sendError(res, 404, 'Organization not found');
    }

    return sendSuccess(res, 200, 'Organization retrieved successfully', org);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve organization', error);
  }
};

export const updateOrg = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid organization ID');
    }

    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const canManage = await isOrgAdmin(userId, id);
    if (!canManage) {
      return sendError(res, 403, 'Forbidden: You are not authorized to update this organization');
    }

    const parseResult = updateOrgSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const updatedOrg = await updateOrgService(id, parseResult.data);
    if (!updatedOrg) {
      return sendError(res, 404, 'Organization not found');
    }

    return sendSuccess(res, 200, 'Organization updated successfully', updatedOrg);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update organization', error);
  }
};

export const deleteOrg = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid organization ID');
    }

    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const canManage = await isOrgAdmin(userId, id);
    if (!canManage) {
      return sendError(res, 403, 'Forbidden: You are not authorized to delete this organization');
    }

    const deletedOrg = await deleteOrgService(id);
    if (!deletedOrg) {
      return sendError(res, 404, 'Organization not found');
    }

    return sendSuccess(res, 200, 'Organization deleted successfully', deletedOrg);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete organization', error);
  }
};
