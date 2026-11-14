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

const roundInterviewerSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'number') return { interviewerId: val };
    if (typeof val === 'string') {
      if (val.includes('@')) return { interviewerEmail: val.trim() };
      const num = parseInt(val, 10);
      if (!isNaN(num)) return { interviewerId: num };
    }
    if (val && typeof val === 'object') {
      const id = val.interviewerId ?? val.id;
      const email = val.interviewerEmail ?? val.email;
      return {
        ...(id !== undefined ? { interviewerId: Number(id) } : {}),
        ...(email !== undefined ? { interviewerEmail: String(email).trim() } : {}),
      };
    }
    return val;
  },
  z
    .object({
      interviewerId: z.coerce.number().int().positive().optional(),
      interviewerEmail: z.string().email().optional(),
    })
    .refine((data) => data.interviewerId !== undefined || data.interviewerEmail !== undefined, {
      message: 'Each round interviewer must specify either interviewerId or interviewerEmail',
    })
);

const interviewRoundSchema = z.preprocess(
  (val: any) => {
    if (!val || typeof val !== 'object') return val;
    const roundInterviewers = Array.isArray(val.interviewers) ? [...val.interviewers] : [];
    if (Array.isArray(val.interviewerIds)) {
      for (const id of val.interviewerIds) {
        roundInterviewers.push({ interviewerId: id });
      }
    }
    return { ...val, interviewers: roundInterviewers };
  },
  z.object({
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
  })
);

const normalizeInterviewerIds = (body: any) => {
  if (!body || typeof body !== 'object') return body;
  if (body.interviewerIds !== undefined) return body;
  if (Array.isArray(body.interviewers)) {
    const extracted = body.interviewers.map((item: any) => {
      if (typeof item === 'number' || typeof item === 'string') return item;
      if (item && typeof item === 'object') return item.interviewerId ?? item.id;
      return item;
    });
    return { ...body, interviewerIds: extracted };
  }
  return body;
};

const interviewerIdsSchema = z
  .array(z.coerce.number().int().positive('Each interviewerId must be a positive integer'));

// Zod schemas (userId & orgId strictly bound to tenant context to prevent tampering)
const createJobPostSchema = z.preprocess(
  normalizeInterviewerIds,
  z.object({
    orgId: z.coerce.number().int().positive().optional(),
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
    interviewerIds: interviewerIdsSchema.optional(),
  })
);

const updateJobPostSchema = z.preprocess(
  normalizeInterviewerIds,
  z.object({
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
    interviewerIds: interviewerIdsSchema.optional(),
  })
);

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
    // Strictly isolate queries to the authenticated tenant organization
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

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

    // Tenant isolation: ensure job post belongs to the caller's organization
    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && jobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job post');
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

    // Tenant isolation: ensure job post belongs to the caller's organization
    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingJobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to modify this job post');
    }

    // Prevent changing the tenant orgId on update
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

    // Verify job post exists
    const existingJobPost = await getJobPostByIdService(id);
    if (!existingJobPost) {
      return sendError(res, 404, 'Job post not found');
    }

    // Tenant isolation: ensure job post belongs to the caller's organization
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
