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

const EMPLOYMENT_TYPES = [
  'Full Time',
  'Part Time',
  'Contract',
  'Temporary',
  'Internship',
  'Other',
] as const;

const normalizeEmploymentType = (val: unknown) => {
  if (typeof val !== 'string') return val;
  const cleaned = val.trim().toLowerCase().replace(/[-_]/g, ' ');
  const matched = EMPLOYMENT_TYPES.find(
    (type) => type.toLowerCase() === cleaned
  );
  return matched || val;
};

const employmentTypeSchema = z.preprocess(
  normalizeEmploymentType,
  z.enum(EMPLOYMENT_TYPES)
);

const roundInterviewerSchema = z.object({
  interviewerEmail: z.string().email('Valid interviewer email is required'),
});

const interviewRoundSchema = z.object({
  roundNumber: z.coerce.number().int().positive('roundNumber must be a positive number'),
  name: z.string().min(1, 'Round name is required'),
  title: z.string().optional(),
  type: z
    .enum(['ai_interview', 'technical', 'coding_challenge', 'behavioral', 'managerial', 'hr', 'other'])
    .default('technical')
    .optional(),
  description: z.string().optional().nullable(),
  durationMinutes: z.coerce.number().int().positive().default(45).optional(),
  interviewers: z.array(roundInterviewerSchema).optional().default([]),
});

// Zod schemas (userId & orgId strictly removed from body validation to prevent tampering)
const createJobPostSchema = z.object({
  orgId: z.number(),
  title: z.string().min(1, 'Title is required'),
  description: z.string().min(1, 'Description is required'),
  skills: z.string().optional().nullable(),
  minExperienceYears: z.coerce.number().int().min(0).optional().default(0),
  noticePeriod: z.string().optional().nullable(),
  salary: z.string().optional().nullable(),
  salaryRange: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  employmentType: employmentTypeSchema.optional().default('Full Time'),
  status: z.enum(['draft', 'published', 'closed']).optional().default('draft'),
  interviewRounds: z.coerce.number().int().min(1).optional(),
  hideSalary: z.boolean().optional().default(false),
  applicationDeadline: z.coerce.date().optional().nullable(),
  publishedAt: z.coerce.date().optional().nullable(),
  closedAt: z.coerce.date().optional().nullable(),
  rounds: z.array(interviewRoundSchema).optional(),
});

const updateJobPostSchema = z.object({
  title: z.string().min(1).optional(),
  description: z.string().min(1).optional(),
  skills: z.string().optional().nullable(),
  minExperienceYears: z.coerce.number().int().min(0).optional().nullable(),
  noticePeriod: z.string().optional().nullable(),
  salary: z.string().optional().nullable(),
  salaryRange: z.string().optional().nullable(),
  location: z.string().optional().nullable(),
  employmentType: employmentTypeSchema.optional(),
  status: z.enum(['draft', 'published', 'closed']).optional(),
  interviewRounds: z.coerce.number().int().min(1).optional(),
  hideSalary: z.boolean().optional(),
  applicationDeadline: z.coerce.date().optional().nullable(),
  publishedAt: z.coerce.date().optional().nullable(),
  closedAt: z.coerce.date().optional().nullable(),
  rounds: z.array(interviewRoundSchema).optional(),
});

export const createJobPost = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;

    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const parseResult = createJobPostSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const payload = parseResult.data;

    const jobPost = await createJobPostService({
      ...payload,
      userId,
    });

    return sendSuccess(res, 201, 'Job post created successfully', jobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to create job post', error);
  }
};

export const getAllJobPosts = async (req: Request, res: Response) => {
  try {
    const queryOrgId = req.query.orgId ? parseInt(req.query.orgId as string, 10) : undefined;
    const orgId = !isNaN(queryOrgId!) ? queryOrgId : undefined;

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
    // TODO: re-implement via org_members lookup once membership service is ready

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
    // TODO: re-implement via org_members lookup once membership service is ready

    const deletedJobPost = await deleteJobPostService(id);
    return sendSuccess(res, 200, 'Job post deleted successfully', deletedJobPost);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete job post', error);
  }
};
