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
} from '../../services/jobApplication.service';
import { screeningQueue } from "../../queues/screening"
// ----------------------------------------------------
// VALIDATION SCHEMAS
// ----------------------------------------------------

const applicationStatusSchema = z.enum(APPLICATION_STATUSES);
const roundStatusSchema = z.enum(ROUND_STATUSES);
const roundResultSchema = z.enum(ROUND_RESULTS);
const roundScoreSchema = z.enum(ROUND_SCORES);

// Zod schemas (status, round progress, and AI evaluations are strictly excluded from creation to prevent tampering)
const createJobApplicationSchema = z.object({
  jobPostId: z.coerce.number().int().positive('jobPostId must be a positive integer'),
  name: z.string().trim().min(1, 'Candidate name is required'),
  email: z.string().trim().email('Valid email address is required'),
  phone: z.string().trim().optional().nullable(),
  resumeUrl: z.string().trim().min(1, 'Resume is required'),
  currentCity: z.string().trim().optional().nullable(),
  currentSalary: z.string().trim().optional().nullable(),
  expectedSalary: z.string().trim().optional().nullable(),
  experienceYears: z.string().trim().optional().nullable(),
  portfolioUrl: z.string().trim().optional().nullable(),
  linkedinUrl: z.string().trim().optional().nullable(),
});

const updateJobApplicationSchema = z.object({
  name: z.string().trim().min(1).optional(),
  email: z.string().trim().email().optional(),
  phone: z.string().trim().optional().nullable(),
  resumeUrl: z.string().trim().min(1).optional(),
  currentCity: z.string().trim().optional().nullable(),
  currentSalary: z.string().trim().optional().nullable(),
  expectedSalary: z.string().trim().optional().nullable(),
  experienceYears: z.string().trim().optional().nullable(),
  portfolioUrl: z.string().trim().optional().nullable(),
  linkedinUrl: z.string().trim().optional().nullable(),
  status: applicationStatusSchema.optional(),
  currentRoundNumber: z.coerce.number().int().positive().optional(),
  rejectedAtRound: z.coerce.number().int().positive().optional().nullable(),
  aiMatchScore: z.coerce.number().int().min(0).max(100).optional().nullable(),
  aiScreeningSummary: z.string().optional().nullable(),
});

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
  status: roundStatusSchema.optional().default('pending'),
  result: roundResultSchema.optional().default('pending'),
  score: roundScoreSchema.optional().nullable(),
  scheduledAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  feedback: z.string().optional().nullable(),
});

const updateInterviewRoundSchema = z.object({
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

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 10;

    const result = await getAllJobApplicationsService({
      jobPostId,
      status,
      search,
      minAiMatchScore,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 10,
    });

    return sendSuccess(res, 200, 'Job applications retrieved successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve job applications', error);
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

    const updated = await updateJobApplicationService(id, parseResult.data);
    return sendSuccess(res, 200, 'Job application updated successfully', updated);
  } catch (error: any) {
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

    const updated = await updateJobApplicationService(id, parseResult.data);
    return sendSuccess(res, 200, 'Job application status updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update status', error);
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

    const deleted = await deleteApplicationInterviewRoundService(roundId);
    return sendSuccess(res, 200, 'Interview round deleted successfully', deleted);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete interview round', error);
  }
};
