import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  createJobPost as createJobPostService,
  getAllJobPosts as getAllJobPostsService,
  getJobPostById as getJobPostByIdService,
  updateJobPost as updateJobPostService,
  deleteJobPost as deleteJobPostService,
} from '../../services/jobPost.service';

// Zod schemas (userId & orgId strictly removed from body validation to prevent tampering)
const createJobPostSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  skills: z.string().optional(),
  noticePeriod: z.string().optional(),
  salaryRange: z.string().optional(),
  location: z.string().optional(),
  employmentType: z.string().optional(),
  status: z.string().optional().default('draft'),
  applicationDeadline: z.coerce.date().optional(),
  publishedAt: z.coerce.date().optional(),
  closedAt: z.coerce.date().optional(),
});

const updateJobPostSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  skills: z.string().optional(),
  noticePeriod: z.string().optional(),
  salaryRange: z.string().optional(),
  location: z.string().optional(),
  employmentType: z.string().optional(),
  status: z.string().optional(),
  applicationDeadline: z.coerce.date().optional(),
  publishedAt: z.coerce.date().optional(),
  closedAt: z.coerce.date().optional(),
});

export const createJobPost = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    const orgId = req.user?.orgId;

    if (!userId || !orgId) {
      return sendError(res, 401, 'Unauthorized: User ID and Organization ID must be present in token');
    }

    const parseResult = createJobPostSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const payload = parseResult.data;

    // Strictly assign userId and orgId from authenticated JWT token payload
    const jobPost = await createJobPostService({
      ...payload,
      userId,
      orgId,
    });

    return sendSuccess(res, 201, 'Job post created successfully', jobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to create job post', error);
  }
};

export const getAllJobPosts = async (req: Request, res: Response) => {
  try {
    // Default to the user's organization from JWT token unless specified
    const tokenOrgId = req.user?.orgId;
    const queryOrgId = req.query.orgId ? parseInt(req.query.orgId as string, 10) : undefined;
    const orgId = !isNaN(queryOrgId!) ? queryOrgId : tokenOrgId;

    const queryUserId = req.query.userId ? parseInt(req.query.userId as string, 10) : undefined;
    const userId = !isNaN(queryUserId!) ? queryUserId : undefined;

    const status = req.query.status as string | undefined;
    const search = req.query.search as string | undefined;

    // Pagination query parameters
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

    return sendSuccess(res, 200, 'Job post retrieved successfully', jobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve job post', error);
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

    // Verify job post exists
    const existingJobPost = await getJobPostByIdService(id);
    if (!existingJobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    // Check ownership: ensure user belongs to the same organization
    if (req.user?.orgId && existingJobPost.orgId !== req.user.orgId) {
      return sendError(res, 403, 'Forbidden: You cannot modify job posts belonging to another organization');
    }

    const updatedJobPost = await updateJobPostService(id, parseResult.data);
    return sendSuccess(res, 200, 'Job post updated successfully', updatedJobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update job post', error);
  }
};

export const deleteJobPost = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job post ID');
    }

    // Verify job post exists
    const existingJobPost = await getJobPostByIdService(id);
    if (!existingJobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    // Check ownership: ensure user belongs to the same organization
    if (req.user?.orgId && existingJobPost.orgId !== req.user.orgId) {
      return sendError(res, 403, 'Forbidden: You cannot delete job posts belonging to another organization');
    }

    const deletedJobPost = await deleteJobPostService(id);
    return sendSuccess(res, 200, 'Job post deleted successfully', deletedJobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete job post', error);
  }
};
