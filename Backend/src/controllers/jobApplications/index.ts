import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import { uploadResumeToStorage, deleteResumeFromStorage } from '../../services/storage.service';
import {
  APPLICATION_STATUSES,
  ROUND_STATUSES,
  ROUND_RESULTS,
  ROUND_SCORES,
  createJobApplication as createJobApplicationService,
  getAllJobApplications as getAllJobApplicationsService,
  getJobApplicationById as getJobApplicationByIdService,
  updateJobApplication as updateJobApplicationService,
  deleteJobApplication as deleteJobApplicationService,
  saveAiScreeningResult as saveAiScreeningResultService,
  getApplicationInterviewRounds as getApplicationInterviewRoundsService,
  getApplicationInterviewRoundById as getApplicationInterviewRoundByIdService,
  createApplicationInterviewRound as createApplicationInterviewRoundService,
  updateApplicationInterviewRound as updateApplicationInterviewRoundService,
  deleteApplicationInterviewRound as deleteApplicationInterviewRoundService,
  finalizeCandidateDecision as finalizeCandidateDecisionService,
} from '../../services/jobApplication.service';
import { screeningQueue } from "../../queues/screening"
// ----------------------------------------------------
// VALIDATION SCHEMAS
// ----------------------------------------------------

const applicationStatusSchema = z.enum(APPLICATION_STATUSES);
const roundStatusSchema = z.enum(ROUND_STATUSES);
const roundResultSchema = z.enum(ROUND_RESULTS);
const roundScoreSchema = z.enum(ROUND_SCORES);

const normalizePreferredSlotItem = (item: unknown): unknown => {
  if (item instanceof Date) return item.toISOString();
  if (typeof item === 'string') return item.trim();
  if (item && typeof item === 'object') {
    const obj = item as Record<string, any>;
    const direct = obj.startTime ?? obj.dateTime ?? obj.datetime ?? obj.slot;
    if (typeof direct === 'string') return direct.trim();
    if (typeof obj.date === 'string' && typeof (obj.time ?? obj.startTime) === 'string') {
      const timeStr = String(obj.time ?? obj.startTime).trim();
      const normalizedTime = /^\d{1,2}:\d{2}$/.test(timeStr) ? `${timeStr}:00` : timeStr;
      return `${obj.date.trim()}T${normalizedTime}Z`;
    }
  }
  return item;
};

const parsePreferredSlotsInput = (raw: unknown): unknown => {
  let value = raw;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        value = JSON.parse(trimmed);
      } catch {
        return raw;
      }
    }
  }
  if (!Array.isArray(value)) return value;
  return value.map(normalizePreferredSlotItem);
};

const preferredSlotsSchema = z.preprocess(
  parsePreferredSlotsInput,
  z
    .array(
      z
        .string()
        .refine((val) => !isNaN(new Date(val).getTime()), {
          message: 'Each preferred slot must be a valid date and time',
        })
        .transform((val) => new Date(val).toISOString())
    )
    .length(3, 'Exactly 3 preferred interview date and time slots are required')
    .superRefine((slots, ctx) => {
      const now = new Date();
      const maxDate = new Date(now);
      maxDate.setDate(maxDate.getDate() + 5);
      maxDate.setHours(23, 59, 59, 999);

      const seen = new Set<number>();

      slots.forEach((slotIso, index) => {
        const slotDate = new Date(slotIso);
        const ts = slotDate.getTime();

        if (seen.has(ts)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index],
            message: 'Preferred interview slots must be distinct',
          });
        }
        seen.add(ts);

        if (ts < now.getTime()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index],
            message: 'Preferred interview slots cannot be in the past',
          });
        } else if (ts > maxDate.getTime()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index],
            message: 'Preferred interview slots must fall within the next 5 days starting from today',
          });
        }
      });
    })
);

// Zod schemas (status, round progress, and AI evaluations are strictly excluded from creation to prevent tampering)
const createJobApplicationSchema = z.preprocess(
  (body: any) => {
    if (!body || typeof body !== 'object') return body;
    return {
      ...body,
      preferredSlots: body.preferredSlots ?? body.preferredInterviewSlots,
    };
  },
  z.object({
    jobPostId: z.coerce.number().int().positive('jobPostId must be a positive integer'),
    name: z.string().trim().min(1, 'Candidate name is required'),
    email: z.string().trim().toLowerCase().email('Valid email address is required'),
    phone: z.string().trim().optional().nullable(),
    resumeUrl: z.string().trim().min(1, 'Resume is required'),
    currentCity: z.string().trim().optional().nullable(),
    currentSalary: z.string().trim().optional().nullable(),
    expectedSalary: z.string().trim().optional().nullable(),
    experienceYears: z.string().trim().optional().nullable(),
    portfolioUrl: z.string().trim().optional().nullable(),
    linkedinUrl: z.string().trim().optional().nullable(),
    preferredSlots: preferredSlotsSchema,
  })
);

const updateJobApplicationSchema = z.preprocess(
  (body: any) => {
    if (!body || typeof body !== 'object') return body;
    const copy = { ...body };
    if (copy.preferredSlots === undefined && copy.preferredInterviewSlots !== undefined) {
      copy.preferredSlots = copy.preferredInterviewSlots;
    }
    return copy;
  },
  z.object({
    name: z.string().trim().min(1).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().optional().nullable(),
    resumeUrl: z.string().trim().min(1).optional(),
    currentCity: z.string().trim().optional().nullable(),
    currentSalary: z.string().trim().optional().nullable(),
    expectedSalary: z.string().trim().optional().nullable(),
    experienceYears: z.string().trim().optional().nullable(),
    portfolioUrl: z.string().trim().optional().nullable(),
    linkedinUrl: z.string().trim().optional().nullable(),
    preferredSlots: preferredSlotsSchema.optional(),
    status: applicationStatusSchema.optional(),
    currentRoundNumber: z.coerce.number().int().positive().optional(),
    rejectedAtRound: z.coerce.number().int().positive().optional().nullable(),
    aiMatchScore: z.coerce.number().int().min(0).max(100).optional().nullable(),
    aiScreeningSummary: z.string().optional().nullable(),
  })
);

const updateJobApplicationStatusSchema = z.object({
  status: applicationStatusSchema,
  rejectedAtRound: z.coerce.number().int().positive().optional().nullable(),
  currentRoundNumber: z.coerce.number().int().positive().optional(),
});

const aiScreeningResultSchema = z.object({
  applicationId: z.coerce.number().int().positive().optional(),
  aiMatchScore: z.coerce.number().int().min(0).max(100),
  status: applicationStatusSchema,
  matchedSkills: z.array(z.string()).optional().default([]),
  missingSkills: z.array(z.string()).optional().default([]),
  aiScreeningSummary: z.string().trim().min(1, 'aiScreeningSummary is required'),
});

const createInterviewRoundSchema = z.object({
  roundId: z.coerce.number().int().positive().optional(),
  roundNumber: z.coerce.number().int().positive().optional().default(1),
  name: z.string().trim().optional(),
  interviewerId: z.coerce.number().int().positive().optional().nullable(),
  status: roundStatusSchema.optional().default('pending'),
  result: roundResultSchema.optional().default('pending'),
  score: roundScoreSchema.optional().nullable(),
  scheduledAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  feedback: z.string().optional().nullable(),
});

const updateInterviewRoundSchema = z.object({
  interviewerId: z.coerce.number().int().positive().optional().nullable(),
  status: roundStatusSchema.optional(),
  result: roundResultSchema.optional(),
  score: roundScoreSchema.optional().nullable(),
  scheduledAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  feedback: z.string().optional().nullable(),
});

// ----------------------------------------------------
// JOB APPLICATIONS CONTROLLERS
// ----------------------------------------------------

export const uploadResumeOnly = async (req: Request, res: Response) => {
  try {
    if (!req.file) {
      return sendError(
        res,
        400,
        'Resume file is required. Upload a file (PDF, DOC, or DOCX, max 10MB) in the "resume" field.'
      );
    }

    const resumeUrl = await uploadResumeToStorage(req.file);
    return sendSuccess(res, 200, 'Resume uploaded successfully', { resumeUrl });
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to upload resume', error);
  }
};

export const createJobApplication = async (req: Request, res: Response) => {
  try {
    // Upload resume file to Supabase Storage if provided
    let resumeUrl: string | undefined;
    if (req.file) {
      resumeUrl = await uploadResumeToStorage(req.file);
    }

    // A resume must be provided either as a file upload or as a URL in the body
    if (!resumeUrl && !req.body.resumeUrl) {
      return sendError(res, 400, 'Resume is required. Upload a file (PDF, DOC, or DOCX, max 10MB) in the "resume" field.');
    }

    // Merge the uploaded resume URL into the body for validation
    const bodyWithResume = { ...req.body, resumeUrl: resumeUrl || req.body.resumeUrl };

    const parseResult = createJobApplicationSchema.safeParse(bodyWithResume);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const application = await createJobApplicationService(parseResult.data);
    const job = await screeningQueue.add("process-screening", {
      application,
      jobPost: application.jobPost,
    });

    return sendSuccess(res, 201, 'Job application submitted successfully', application);
  } catch (error: any) {
    if (
      error.statusCode === 409 ||
      error.code === 'DUPLICATE_APPLICATION' ||
      error.message?.includes('already applied')
    ) {
      return sendError(res, 409, error.message || 'Candidate has already applied for this job position');
    }
    if (error.message?.includes('does not exist')) {
      return sendError(res, 404, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to submit job application', error);
  }
};

export const getAllJobApplications = async (req: Request, res: Response) => {
  try {
    const queryJobPostId = req.query.jobPostId
      ? parseInt(req.query.jobPostId as string, 10)
      : undefined;
    const jobPostId = !isNaN(queryJobPostId!) ? queryJobPostId : undefined;

    const statusParam = req.query.status as string | undefined;
    const status = statusParam && APPLICATION_STATUSES.includes(statusParam as any)
      ? (statusParam as any)
      : undefined;

    const search = req.query.search as string | undefined;

    const queryMinScore = req.query.minAiMatchScore
      ? parseInt(req.query.minAiMatchScore as string, 10)
      : undefined;
    const minAiMatchScore = !isNaN(queryMinScore!) ? queryMinScore : undefined;

    const pendingDecisionRaw =
      req.query.pendingFinalDecision ?? req.query.allRoundsPassed;
    const pendingFinalDecision =
      pendingDecisionRaw === 'true'
        ? true
        : pendingDecisionRaw === 'false'
          ? false
          : undefined;

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

    const result = await getAllJobApplicationsService({
      orgId,
      jobPostId,
      status,
      search,
      minAiMatchScore,
      pendingFinalDecision,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 10,
    });

    return sendSuccess(res, 200, 'Job applications retrieved successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve job applications', error);
  }
};

export const getPendingDecisionApplications = async (req: Request, res: Response) => {
  try {
    const queryJobPostId = req.query.jobPostId
      ? parseInt(req.query.jobPostId as string, 10)
      : undefined;
    const jobPostId = !isNaN(queryJobPostId!) ? queryJobPostId : undefined;
    const search = req.query.search as string | undefined;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;
    const orgId = req.orgId ?? (req.user?.orgId || undefined);

    const result = await getAllJobApplicationsService({
      orgId,
      jobPostId,
      search,
      pendingFinalDecision: true,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 10,
    });

    return sendSuccess(
      res,
      200,
      'Applications with all rounds passed and pending final decision retrieved successfully',
      result
    );
  } catch (error: any) {
    return sendError(
      res,
      500,
      error.message || 'Failed to retrieve pending decision applications',
      error
    );
  }
};

export const getJobApplicationById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job application ID');
    }

    const application = await getJobApplicationByIdService(id);
    if (!application) {
      return sendError(res, 404, 'Job application not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && application.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job application');
    }

    return sendSuccess(res, 200, 'Job application retrieved successfully', application);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve job application', error);
  }
};

export const updateJobApplication = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job application ID');
    }

    const parseResult = updateJobApplicationSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existingApplication = await getJobApplicationByIdService(id);
    if (!existingApplication) {
      return sendError(res, 404, 'Job application not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingApplication.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job application');
    }

    const updated = await updateJobApplicationService(id, parseResult.data);
    return sendSuccess(res, 200, 'Job application updated successfully', updated);
  } catch (error: any) {
    if (
      error.statusCode === 409 ||
      error.code === 'DUPLICATE_APPLICATION' ||
      error.message?.includes('already exists')
    ) {
      return sendError(res, 409, error.message || 'Another application with this email already exists');
    }
    return sendError(res, 500, error.message || 'Failed to update job application', error);
  }
};

export const updateJobApplicationStatus = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job application ID');
    }

    const parseResult = updateJobApplicationStatusSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existingApplication = await getJobApplicationByIdService(id);
    if (!existingApplication) {
      return sendError(res, 404, 'Job application not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingApplication.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job application');
    }

    const updated = await updateJobApplicationService(id, parseResult.data);
    return sendSuccess(res, 200, 'Job application status updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update status', error);
  }
};

const finalizeDecisionSchema = z.object({
  decision: z.enum(['selected', 'offered', 'hired', 'rejected']),
  notes: z.string().trim().optional().nullable(),
});

export const finalizeCandidateDecision = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job application ID');
    }

    const userId = req.user?.userId;
    const email = req.user?.email;
    if (!userId || !email) {
      return sendError(res, 401, 'Unauthorized');
    }

    const parseResult = finalizeDecisionSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const result = await finalizeCandidateDecisionService({
      applicationId: id,
      decision: parseResult.data.decision,
      notes: parseResult.data.notes ?? null,
      decidedByUserId: userId,
      decidedByEmail: email,
    });

    return sendSuccess(res, 200, 'Candidate decision finalized successfully', result);
  } catch (error: any) {
    if (error.message?.includes('not exist')) {
      return sendError(res, 404, error.message);
    }
    if (error.message?.includes('Forbidden')) {
      return sendError(res, 403, error.message);
    }
    if (error.message?.includes('Cannot ')) {
      return sendError(res, 400, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to finalize candidate decision', error);
  }
};

export const saveAiScreeningResult = async (req: Request, res: Response) => {
  try {
    const rawAppId = req.params.id || req.body.applicationId;
    const applicationId = parseInt(rawAppId as string, 10);

    if (isNaN(applicationId)) {
      return sendError(res, 400, 'A valid applicationId must be provided in the URL or body');
    }

    const parseResult = aiScreeningResultSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const result = await saveAiScreeningResultService({
      applicationId,
      ...parseResult.data,
    });

    return sendSuccess(res, 200, 'AI screening result processed successfully', result);
  } catch (error: any) {
    if (error.message?.includes('not exist')) {
      return sendError(res, 404, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to process AI screening result', error);
  }
};

export const deleteJobApplication = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid job application ID');
    }

    const existingApplication = await getJobApplicationByIdService(id);
    if (!existingApplication) {
      return sendError(res, 404, 'Job application not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingApplication.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job application');
    }

    // Delete resume from Supabase Storage if it exists
    if (existingApplication.resumeUrl) {
      await deleteResumeFromStorage(existingApplication.resumeUrl);
    }

    const deleted = await deleteJobApplicationService(id);
    return sendSuccess(res, 200, 'Job application deleted successfully', deleted);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete job application', error);
  }
};

// ----------------------------------------------------
// APPLICATION INTERVIEW ROUNDS CONTROLLERS
// ----------------------------------------------------

export const getApplicationInterviewRounds = async (req: Request, res: Response) => {
  try {
    const applicationId = parseInt(req.params.applicationId as string, 10);
    if (isNaN(applicationId)) {
      return sendError(res, 400, 'Invalid application ID');
    }

    const existingApplication = await getJobApplicationByIdService(applicationId);
    if (!existingApplication) {
      return sendError(res, 404, 'Job application not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingApplication.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job application');
    }

    const rounds = await getApplicationInterviewRoundsService(applicationId);
    return sendSuccess(res, 200, 'Interview rounds retrieved successfully', rounds);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interview rounds', error);
  }
};

export const getApplicationInterviewRoundById = async (req: Request, res: Response) => {
  try {
    const roundId = parseInt((req.params.roundId || req.params.id) as string, 10);
    if (isNaN(roundId)) {
      return sendError(res, 400, 'Invalid interview round ID');
    }

    const round = await getApplicationInterviewRoundByIdService(roundId);
    if (!round) {
      return sendError(res, 404, 'Interview round not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && (round as any).application?.orgId && (round as any).application.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this interview round');
    }

    return sendSuccess(res, 200, 'Interview round retrieved successfully', round);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interview round', error);
  }
};

export const createApplicationInterviewRound = async (req: Request, res: Response) => {
  try {
    const applicationId = parseInt(req.params.applicationId as string, 10);
    if (isNaN(applicationId)) {
      return sendError(res, 400, 'Invalid application ID');
    }

    const parseResult = createInterviewRoundSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existingApplication = await getJobApplicationByIdService(applicationId);
    if (!existingApplication) {
      return sendError(res, 404, 'Job application not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && existingApplication.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this job application');
    }

    const round = await createApplicationInterviewRoundService({
      ...parseResult.data,
      applicationId,
    });

    return sendSuccess(res, 201, 'Interview round created successfully', round);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to create interview round', error);
  }
};

export const updateApplicationInterviewRound = async (req: Request, res: Response) => {
  try {
    const roundId = parseInt((req.params.roundId || req.params.id) as string, 10);
    if (isNaN(roundId)) {
      return sendError(res, 400, 'Invalid interview round ID');
    }

    const parseResult = updateInterviewRoundSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const existingRound = await getApplicationInterviewRoundByIdService(roundId);
    if (!existingRound) {
      return sendError(res, 404, 'Interview round not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && (existingRound as any).application?.orgId && (existingRound as any).application.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to modify this interview round');
    }

    const updated = await updateApplicationInterviewRoundService(roundId, parseResult.data);
    return sendSuccess(res, 200, 'Interview round updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update interview round', error);
  }
};

export const deleteApplicationInterviewRound = async (req: Request, res: Response) => {
  try {
    const roundId = parseInt((req.params.roundId || req.params.id) as string, 10);
    if (isNaN(roundId)) {
      return sendError(res, 400, 'Invalid interview round ID');
    }

    const existingRound = await getApplicationInterviewRoundByIdService(roundId);
    if (!existingRound) {
      return sendError(res, 404, 'Interview round not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && (existingRound as any).application?.orgId && (existingRound as any).application.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to delete this interview round');
    }

    const deleted = await deleteApplicationInterviewRoundService(roundId);
    return sendSuccess(res, 200, 'Interview round deleted successfully', deleted);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete interview round', error);
  }
};
