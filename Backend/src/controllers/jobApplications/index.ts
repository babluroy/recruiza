import { Request, Response } from 'express';
import { eq, and, or } from 'drizzle-orm';
import { db, interviewers } from '../../db_schemas';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import { uploadResumeToStorage, deleteResumeFromStorage } from '../../services/storage.service';
import {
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
import { screeningQueue } from '../../queues/screening';
import { APPLICATION_STATUSES } from '../../constants';
import {
  createJobApplicationSchema,
  updateJobApplicationSchema,
  updateJobApplicationStatusSchema,
  aiScreeningResultSchema,
  finalizeDecisionSchema,
  createInterviewRoundSchema,
  updateInterviewRoundSchema,
} from '../../validations';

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
    if (
      error.statusCode === 400 ||
      error.code === 'DEADLINE_PASSED' ||
      error.code === 'JOB_CLOSED' ||
      error.code === 'JOB_NOT_PUBLISHED'
    ) {
      return sendError(res, 400, error.message);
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

    // If caller is a regular member (interviewer), ensure they can only score their assigned round
    if (req.orgRole === 'member') {
      const [interviewerRecord] = await db
        .select({ id: interviewers.id, email: interviewers.email })
        .from(interviewers)
        .where(
          and(
            eq(interviewers.orgId, orgId!),
            or(
              eq(interviewers.userId, req.user!.userId),
              eq(interviewers.email, req.user!.email.toLowerCase())
            )
          )
        )
        .limit(1);

      const isAssigned =
        interviewerRecord &&
        (existingRound.interviewerId === interviewerRecord.id ||
          (existingRound.interviewer?.email &&
            existingRound.interviewer.email.toLowerCase() === interviewerRecord.email.toLowerCase()));

      if (!isAssigned) {
        return sendError(
          res,
          403,
          'Forbidden: You are only allowed to score and evaluate the interview round assigned to you'
        );
      }

      // Interviewers are only allowed to submit score, result, feedback, status, and completedAt
      const allowedData = {
        score: parseResult.data.score,
        result: parseResult.data.result,
        status: parseResult.data.status,
        feedback: parseResult.data.feedback,
        completedAt: parseResult.data.completedAt,
      };

      const updated = await updateApplicationInterviewRoundService(roundId, allowedData);
      return sendSuccess(res, 200, 'Interview round evaluated successfully', updated);
    }

    const updated = await updateApplicationInterviewRoundService(roundId, parseResult.data);
    return sendSuccess(res, 200, 'Interview round updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update interview round', error);
  }
};

export const deleteApplicationInterviewRound = async (req: Request, res: Response) => {
  try {
    if (req.orgRole === 'member') {
      return sendError(res, 403, 'Forbidden: Only organization admins can delete interview rounds');
    }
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
