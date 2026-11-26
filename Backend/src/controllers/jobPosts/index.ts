import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  createJobPost as createJobPostService,
  getAllJobPosts as getAllJobPostsService,
  getJobPostById as getJobPostByIdService,
  getPublicJobPostById as getPublicJobPostByIdService,
  updateJobPost as updateJobPostService,
  deleteJobPost as deleteJobPostService,
  resetJobApplicationLimit as resetJobApplicationLimitService,
} from '../../services/jobPost.service';
import {
  createJobPostSchema,
  updateJobPostSchema,
  resetJobApplicationLimitSchema,
} from '../../validations/jobPost.validations';
import { isOrgAdmin } from '../../services/orgMember.service';

export const createJobPost = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    if (!orgId) {
      return sendError(res, 403, 'Forbidden: Organization context is required to create a job post');
    }

    const parseResult = createJobPostSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const payload = parseResult.data;

    const jobPost = await createJobPostService({
      ...payload,
      orgId,
      userId,
    });

    return sendSuccess(res, 201, 'Job post created successfully', jobPost);
  } catch (error: any) {
    if (
      error.message?.includes('interviewer') ||
      error.message?.includes('Interviewer')
    ) {
      return sendError(res, 400, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to create job post', error);
  }
};

export const getAllJobPosts = async (req: Request, res: Response) => {
  try {
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

    const queryUserId = req.query.userId ? parseInt(req.query.userId as string, 10) : undefined;
    const userId = !isNaN(queryUserId!) ? queryUserId : undefined;

    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const result = await getAllJobPostsService({
      orgId,
      userId,
      status,
      search,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 10,
    });

    return sendSuccess(res, 200, 'Job posts retrieved successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve job posts', error);
  }
};

export const getJobPostById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job post ID');
    }

    const jobPost = await getJobPostByIdService(id);
    if (!jobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && jobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job post');
    }

    return sendSuccess(res, 200, 'Job post retrieved successfully', jobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve job post', error);
  }
};

export const getPublicJobPostById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job post ID');
    }

    const jobPost = await getPublicJobPostByIdService(id);
    if (!jobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    return sendSuccess(res, 200, 'Public job post retrieved successfully', jobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve public job post', error);
  }
};

export const updateJobPost = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job post ID');
    }

    const parseResult = updateJobPostSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existingJobPost = await getJobPostByIdService(id);
    if (!existingJobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingJobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to modify this job post');
    }

    const updatePayload = { ...parseResult.data };
    delete (updatePayload as any).orgId;

    const updatedJobPost = await updateJobPostService(id, updatePayload);
    return sendSuccess(res, 200, 'Job post updated successfully', updatedJobPost);
  } catch (error: any) {
    if (
      error.message?.includes('interviewer') ||
      error.message?.includes('Interviewer')
    ) {
      return sendError(res, 400, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to update job post', error);
  }
};

export const deleteJobPost = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job post ID');
    }

    const existingJobPost = await getJobPostByIdService(id);
    if (!existingJobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingJobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to delete this job post');
    }

    const deletedJobPost = await deleteJobPostService(id);
    return sendSuccess(res, 200, 'Job post deleted successfully', deletedJobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete job post', error);
  }
};

export const resetJobApplicationLimit = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job post ID');
    }

    const userId = req.user?.userId;
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const existingJobPost = await getJobPostByIdService(id);
    if (!existingJobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    const effectiveOrgId = orgId || existingJobPost.orgId;
    if (existingJobPost.orgId !== effectiveOrgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job post');
    }

    // Verify Admin or HR role
    const hasAdminOrHrRole = await isOrgAdmin(userId, effectiveOrgId);
    if (!hasAdminOrHrRole) {
      return sendError(res, 403, 'Forbidden: Only Admin or HR members can reset or configure application limits');
    }

    const parseResult = resetJobApplicationLimitSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const updatedJobPost = await resetJobApplicationLimitService(id, parseResult.data);
    return sendSuccess(res, 200, 'Application limit updated successfully', updatedJobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to reset application limit', error);
  }
};
