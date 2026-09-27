import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  createOrg as createOrgService,
  getOrgCount as getOrgCountService,
  getAllOrgs as getAllOrgsService,
  getOrgById as getOrgByIdService,
  updateOrg as updateOrgService,
  deleteOrg as deleteOrgService,
} from '../../services/org.service';

const MAX_ORGS_PER_ACCOUNT = 10;

// Zod schemas
const createOrgSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  phone: z.string().optional(),
  plan: z.string().optional().default('free'),
});

const updateOrgSchema = z.object({
  companyName: z.string().min(1).optional(),
  phone: z.string().optional(),
  plan: z.string().optional(),
});

export const createOrg = async (req: Request, res: Response) => {
  try {
    const parseResult = createOrgSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    // Restrict to maximum 10 organizations per account
    const currentOrgCount = await getOrgCountService();
    if (currentOrgCount >= MAX_ORGS_PER_ACCOUNT) {
      return sendError(
        res,
        400,
        `Organization creation limit reached. Maximum ${MAX_ORGS_PER_ACCOUNT} organizations allowed per account.`
      );
    }

    const org = await createOrgService(parseResult.data);
    return sendSuccess(res, 201, 'Organization created successfully', org);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to create organization', error);
  }
};

export const getAllOrgs = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId as number;
    const orgs = await getAllOrgsService(userId);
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

    const deletedOrg = await deleteOrgService(id);
    if (!deletedOrg) {
      return sendError(res, 404, 'Organization not found');
    }

    return sendSuccess(res, 200, 'Organization deleted successfully', deletedOrg);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete organization', error);
  }
};
