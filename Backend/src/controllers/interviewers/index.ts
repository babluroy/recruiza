import { Request, Response } from 'express';
import { eq, and, or } from 'drizzle-orm';
import { db, interviewers } from '../../db_schemas';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  createInterviewer as createInterviewerService,
  getAllInterviewers as getAllInterviewersService,
  getInterviewerById as getInterviewerByIdService,
  updateInterviewer as updateInterviewerService,
  updateInterviewerAvailability as updateInterviewerAvailabilityService,
  deleteInterviewer as deleteInterviewerService,
} from '../../services/interviewer.service';
import {
  createInterviewerSchema,
  updateInterviewerSchema,
  updateAvailabilitySchema,
} from '../../validations/interviewer.validations';

export const createInterviewer = async (req: Request, res: Response) => {
  try {
    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (!orgId) {
      return sendError(res, 403, 'Forbidden: Organization context is required to register an interviewer');
    }

    const parseResult = createInterviewerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const interviewer = await createInterviewerService({
      ...parseResult.data,
      orgId,
    });

    return sendSuccess(res, 201, 'Interviewer created successfully', interviewer);
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      return sendError(res, 409, error.message);
    }
    if (error.message?.includes('does not have an account') || error.message?.includes('create an account first')) {
      return sendError(res, 400, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to create interviewer', error);
  }
};

export const getAllInterviewers = async (req: Request, res: Response) => {
  try {
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

    const role = req.query.role as string | undefined;
    const search = req.query.search as string | undefined;
    const isActive =
      req.query.isActive !== undefined
        ? req.query.isActive === 'true'
        : undefined;

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    const result = await getAllInterviewersService({
      orgId,
      role,
      search,
      isActive,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 20,
    });

    return sendSuccess(res, 200, 'Interviewers retrieved successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interviewers', error);
  }
};

export const getInterviewerById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const interviewer = await getInterviewerByIdService(id);
    if (!interviewer) {
      return sendError(res, 404, 'Interviewer not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && interviewer.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this interviewer');
    }

    return sendSuccess(res, 200, 'Interviewer retrieved successfully', interviewer);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interviewer', error);
  }
};

export const updateInterviewer = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const parseResult = updateInterviewerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existing = await getInterviewerByIdService(id);
    if (!existing) {
      return sendError(res, 404, 'Interviewer not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existing.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to modify this interviewer');
    }

    const updatePayload = { ...parseResult.data };
    delete (updatePayload as any).orgId;

    const updated = await updateInterviewerService(id, updatePayload);
    return sendSuccess(res, 200, 'Interviewer updated successfully', updated);
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      return sendError(res, 409, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to update interviewer', error);
  }
};

export const updateInterviewerAvailability = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const parseResult = updateAvailabilitySchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existing = await getInterviewerByIdService(id);
    if (!existing) {
      return sendError(res, 404, 'Interviewer not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existing.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to modify this interviewer availability');
    }

    const updated = await updateInterviewerAvailabilityService(id, parseResult.data.availability);
    return sendSuccess(res, 200, 'Interviewer availability updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update interviewer availability', error);
  }
};

export const deleteInterviewer = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const existing = await getInterviewerByIdService(id);
    if (!existing) {
      return sendError(res, 404, 'Interviewer not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existing.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to delete this interviewer');
    }

    const deleted = await deleteInterviewerService(id);
    return sendSuccess(res, 200, 'Interviewer deleted successfully', deleted);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete interviewer', error);
  }
};

export const getMyInterviewerProfile = async (req: Request, res: Response) => {
  try {
    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (!req.user || !orgId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const [interviewer] = await db
      .select()
      .from(interviewers)
      .where(
        and(
          eq(interviewers.orgId, orgId),
          or(
            eq(interviewers.userId, req.user.userId),
            eq(interviewers.email, req.user.email.toLowerCase())
          )
        )
      )
      .limit(1);

    return sendSuccess(res, 200, 'Interviewer profile retrieved', interviewer || null);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interviewer profile', error);
  }
};
