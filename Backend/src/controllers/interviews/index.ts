import { Request, Response } from 'express';
import { z } from 'zod';
import { eq, and, or } from 'drizzle-orm';
import { db, interviewers } from '../../db_schemas';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  getAllInterviews as getAllInterviewsService,
  getInterviewById as getInterviewByIdService,
  getInterviewAuthContext,
  submitInterviewFeedback as submitInterviewFeedbackService,
} from '../../services/interviewScheduling.service';
import { ROUND_RESULTS, ROUND_SCORES } from '../../services/jobApplication.service';
import {
  verifyToken,
  verifyInterviewFeedbackToken,
  generateInterviewFeedbackToken,
} from '../../utils/jwt';
import { isOrgAdmin } from '../../services/orgMember.service';
import { config } from '../../config/env';

const submitFeedbackSchema = z.object({
  result: z.enum(ROUND_RESULTS),
  score: z.enum(ROUND_SCORES).optional().nullable(),
  feedback: z.string().trim().min(1, 'Feedback is required'),
  completedAt: z.coerce.date().optional().nullable(),
});

export const getAllInterviews = async (req: Request, res: Response) => {
  try {
    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    const jobPostId = req.query.jobPostId
      ? parseInt(req.query.jobPostId as string, 10)
      : undefined;
    const applicationId = req.query.applicationId
      ? parseInt(req.query.applicationId as string, 10)
      : undefined;
    let interviewerId = req.query.interviewerId
      ? parseInt(req.query.interviewerId as string, 10)
      : undefined;
    const status = req.query.status as string | undefined;
    const resultQuery = req.query.result as string | undefined;
    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    // If caller has role 'member' in this org and didn't specify an interviewerId,
    // automatically scope to their interviewer profile in this org so they see only their interviews.
    if (req.user && orgId && req.orgRole === 'member' && !interviewerId) {
      const [interviewerRecord] = await db
        .select({ id: interviewers.id })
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

      if (interviewerRecord) {
        interviewerId = interviewerRecord.id;
      } else {
        return sendSuccess(res, 200, 'Interviews retrieved successfully', {
          interviews: [],
          pagination: {
            total: 0,
            page: !isNaN(page) ? page : 1,
            limit: !isNaN(limit) ? limit : 20,
            totalPages: 1,
            hasNextPage: false,
            hasPrevPage: false,
          },
        });
      }
    }

    const result = await getAllInterviewsService({
      orgId,
      jobPostId: jobPostId !== undefined && !isNaN(jobPostId) ? jobPostId : undefined,
      applicationId: applicationId !== undefined && !isNaN(applicationId) ? applicationId : undefined,
      interviewerId: interviewerId !== undefined && !isNaN(interviewerId) ? interviewerId : undefined,
      status,
      result: resultQuery,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 20,
    });

    return sendSuccess(res, 200, 'Interviews retrieved successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interviews', error);
  }
};

export const getInterviewById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interview ID');
    }

    const context = await getInterviewAuthContext(id);
    if (!context) {
      return sendError(res, 404, 'Interview not found');
    }

    const orgId = req.orgId ?? (req.user?.orgId || undefined);
    if (orgId && context.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this interview');
    }

    const interview = await getInterviewByIdService(id);
    if (!interview) {
      return sendError(res, 404, 'Interview not found');
    }

    let feedbackToken: string | null = null;
    let feedbackUrl: string | null = null;

    if (interview.interviewerId && interview.interviewer?.email) {
      feedbackToken = generateInterviewFeedbackToken({
        interviewId: interview.id,
        interviewerId: interview.interviewerId,
        interviewerEmail: interview.interviewer.email,
      });
      feedbackUrl = `${config.frontendUrl}/interviews/${interview.id}/feedback?token=${encodeURIComponent(feedbackToken)}`;
    }

    return sendSuccess(res, 200, 'Interview retrieved successfully', {
      ...interview,
      feedbackToken,
      feedbackUrl,
    });
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interview', error);
  }
};

export const submitInterviewFeedback = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interview ID');
    }

    // 1. Validate caller credentials (either signed feedback token OR JWT bearer token)
    const rawFeedbackToken =
      (req.headers['x-feedback-token'] as string | undefined) ||
      (req.query.token as string | undefined) ||
      (req.body?.token as string | undefined);

    const authHeader = req.headers.authorization;
    const bearerToken = authHeader && authHeader.split(' ')[1];

    if (!rawFeedbackToken && !bearerToken) {
      return sendError(res, 401, 'Authentication token or interview feedback token is required');
    }

    let decodedFeedbackToken: ReturnType<typeof verifyInterviewFeedbackToken> | null = null;
    let decodedUser: ReturnType<typeof verifyToken> | null = null;

    if (rawFeedbackToken) {
      try {
        decodedFeedbackToken = verifyInterviewFeedbackToken(rawFeedbackToken);
      } catch (err) {
        return sendError(res, 403, 'Invalid or expired interview feedback token', err);
      }
    } else if (bearerToken) {
      try {
        decodedUser = verifyToken(bearerToken);
      } catch (err) {
        return sendError(res, 403, 'Invalid or expired access token', err);
      }
    }

    // 2. Validate feedback payload
    const parseResult = submitFeedbackSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    // 3. Verify interview exists and check interviewer / org admin authorization
    const context = await getInterviewAuthContext(id);
    if (!context) {
      return sendError(res, 404, 'Interview not found');
    }

    let submittedBy = '';
    if (decodedFeedbackToken) {
      if (
        decodedFeedbackToken.interviewId !== context.id ||
        decodedFeedbackToken.interviewerId !== context.interviewerId
      ) {
        return sendError(
          res,
          403,
          'Forbidden: Feedback token does not match this interview or assigned interviewer'
        );
      }
      submittedBy = decodedFeedbackToken.interviewerEmail;
    } else if (decodedUser) {
      const isAssignedInterviewer =
        decodedUser.email.trim().toLowerCase() === context.interviewerEmail.trim().toLowerCase();
      const isAdmin = isAssignedInterviewer
        ? false
        : await isOrgAdmin(decodedUser.userId, context.orgId);

      if (!isAssignedInterviewer && !isAdmin) {
        return sendError(
          res,
          403,
          'Forbidden: Only the assigned interviewer or an organization admin can submit feedback'
        );
      }
      submittedBy = decodedUser.email.trim().toLowerCase();
    }

    const result = await submitInterviewFeedbackService(id, {
      ...parseResult.data,
      submittedBy,
    });

    return sendSuccess(res, 200, 'Interview feedback submitted successfully', result);
  } catch (error: any) {
    if (error.message?.includes('cancelled')) {
      return sendError(res, 400, error.message);
    }
    if (error.message?.includes('not found')) {
      return sendError(res, 404, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to submit interview feedback', error);
  }
};
