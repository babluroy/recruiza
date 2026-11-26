import { eq, and, ilike, desc, count, sql, inArray, gte } from 'drizzle-orm';
import {
  db,
  jobApplications,
  applicationInterviewRounds,
  jobPosts,
  jobInterviewRounds,
  jobRoundInterviewers,
  interviewers,
  interviews,
  jobPostInterviewers,
} from '../db_schemas';
import { scheduleFirstRoundInterview, isAiScreeningRound } from './interviewScheduling.service';
import { sendInterviewConfirmationEmails, sendCandidateDecisionEmail } from './email.service';
import {
  syncInterviewCalendarEvents,
  cancelInterviewCalendarEvents,
  autoCancelScheduledInterviewsForApplication,
  sanitizeMeetingLink,
  getInterviewFullDetails,
} from './calendar.service';
import { generateInterviewFeedbackToken } from '../utils/jwt';
import { config } from '../config/env';
import { isOrgAdmin } from './orgMember.service';

import {
  APPLICATION_STATUSES,
  ROUND_STATUSES,
  ROUND_RESULTS,
  ROUND_SCORES,
  ApplicationStatus,
  RoundStatus,
  RoundResult,
  RoundScore,
} from '../constants';

export {
  APPLICATION_STATUSES,
  ROUND_STATUSES,
  ROUND_RESULTS,
  ROUND_SCORES,
  ApplicationStatus,
  RoundStatus,
  RoundResult,
  RoundScore,
};

export interface CreateJobApplicationInput {
  jobPostId: number;
  name: string;
  email: string;
  phone?: string | null;
  resumeUrl: string;
  currentCity?: string | null;
  currentSalary?: string | null;
  expectedSalary?: string | null;
  experienceYears?: string | null;
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  preferredSlots: string[];
}

export interface UpdateJobApplicationInput {
  name?: string;
  email?: string;
  phone?: string | null;
  resumeUrl?: string;
  currentCity?: string | null;
  currentSalary?: string | null;
  expectedSalary?: string | null;
  experienceYears?: string | null;
  portfolioUrl?: string | null;
  linkedinUrl?: string | null;
  preferredSlots?: string[];
  status?: ApplicationStatus;
  currentRoundNumber?: number;
  rejectedAtRound?: number | null;
  aiMatchScore?: number | null;
  aiScreeningSummary?: string | null;
}

export interface SaveAiScreeningResultInput {
  applicationId: number;
  aiMatchScore: number;
  status: ApplicationStatus;
  matchedSkills?: string[];
  missingSkills?: string[];
  aiScreeningSummary: string;
}

export interface GetJobApplicationsFilter {
  orgId?: number;
  jobPostId?: number;
  status?: ApplicationStatus;
  search?: string;
  minAiMatchScore?: number;
  pendingFinalDecision?: boolean;
  page?: number;
  limit?: number;
}

export interface PaginatedJobApplications {
  applications: any[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export interface CreateApplicationInterviewRoundInput {
  applicationId: number;
  roundId?: number;
  roundNumber?: number;
  name?: string;
  interviewerId?: number | null;
  status?: RoundStatus;
  result?: RoundResult;
  score?: RoundScore | null;
  scheduledAt?: Date | null;
  completedAt?: Date | null;
  feedback?: string | null;
}

export interface UpdateApplicationInterviewRoundInput {
  interviewerId?: number | null;
  status?: RoundStatus;
  result?: RoundResult;
  score?: RoundScore | null;
  scheduledAt?: Date | null;
  completedAt?: Date | null;
  feedback?: string | null;
}

export const createJobApplication = async (input: CreateJobApplicationInput) => {
  return await db.transaction(async (tx) => {
    // 1. Verify job post exists and fetch requirements
    const [jobPost] = await tx
      .select({
        id: jobPosts.id,
        title: jobPosts.title,
        description: jobPosts.description,
        skills: jobPosts.skills,
        minExperienceYears: jobPosts.minExperienceYears,
        noticePeriod: jobPosts.noticePeriod,
        salary: jobPosts.salary,
        location: jobPosts.location,
        employmentType: jobPosts.employmentType,
        status: jobPosts.status,
        applicationDeadline: jobPosts.applicationDeadline,
        maxApplications: jobPosts.maxApplications,
        applicationLimitResetAt: jobPosts.applicationLimitResetAt,
      })
      .from(jobPosts)
      .where(eq(jobPosts.id, input.jobPostId))
      .limit(1);

    if (!jobPost) {
      throw new Error(`Job post with ID ${input.jobPostId} does not exist`);
    }

    // 1a. Validate job status, application deadline, and max applications limit
    if (jobPost.status === 'closed') {
      const error: any = new Error('This job position is closed and no longer accepting applications');
      error.statusCode = 400;
      error.code = 'JOB_CLOSED';
      throw error;
    }

    if (jobPost.status === 'draft') {
      const error: any = new Error('This job position is not published yet');
      error.statusCode = 400;
      error.code = 'JOB_NOT_PUBLISHED';
      throw error;
    }

    if (jobPost.maxApplications && jobPost.maxApplications > 0) {
      const limitConditions = [eq(jobApplications.jobPostId, input.jobPostId)];
      if (jobPost.applicationLimitResetAt) {
        limitConditions.push(gte(jobApplications.createdAt, jobPost.applicationLimitResetAt));
      }

      const [countRow] = await tx
        .select({ count: count() })
        .from(jobApplications)
        .where(and(...limitConditions));

      const activeCount = countRow?.count ?? 0;
      if (activeCount >= jobPost.maxApplications) {
        const error: any = new Error(
          'This job position has reached its maximum application limit and is no longer accepting submissions.'
        );
        error.statusCode = 400;
        error.code = 'APPLICATION_LIMIT_REACHED';
        throw error;
      }
    }

    if (jobPost.applicationDeadline) {
      const deadline = new Date(jobPost.applicationDeadline);
      if (!isNaN(deadline.getTime())) {
        const deadlineEnd = new Date(deadline);
        // If stored timestamp is at midnight UTC (00:00:00), allow through end of that calendar day UTC
        if (deadline.getUTCHours() === 0 && deadline.getUTCMinutes() === 0 && deadline.getUTCSeconds() === 0) {
          deadlineEnd.setUTCHours(23, 59, 59, 999);
        }
        if (new Date() > deadlineEnd) {
          const error: any = new Error('The application deadline for this job position has passed');
          error.statusCode = 400;
          error.code = 'DEADLINE_PASSED';
          throw error;
        }
      }
    }

    const normalizedEmail = input.email.trim().toLowerCase();

    // 2. Prevent duplicate application: candidate identified by email cannot apply multiple times for the same job post
    const [existingApplication] = await tx
      .select({
        id: jobApplications.id,
        status: jobApplications.status,
      })
      .from(jobApplications)
      .where(
        and(
          eq(jobApplications.jobPostId, input.jobPostId),
          sql`LOWER(TRIM(${jobApplications.email})) = ${normalizedEmail}`
        )
      )
      .limit(1);

    if (existingApplication) {
      const error: any = new Error(
        `A candidate with email "${input.email.trim()}" has already applied for this job position`
      );
      error.statusCode = 409;
      error.code = 'DUPLICATE_APPLICATION';
      throw error;
    }

    // 3. Insert application with safe defaults (status, AI score, summary, and round progress cannot be tampered on creation)
    const [newApplication] = await tx
      .insert(jobApplications)
      .values({
        jobPostId: input.jobPostId,
        name: input.name.trim(),
        email: normalizedEmail,
        phone: input.phone ?? null,
        resumeUrl: input.resumeUrl,
        currentCity: input.currentCity ?? null,
        currentSalary: input.currentSalary ?? null,
        expectedSalary: input.expectedSalary ?? null,
        experienceYears: input.experienceYears ?? null,
        portfolioUrl: input.portfolioUrl ?? null,
        linkedinUrl: input.linkedinUrl ?? null,
        preferredSlots: input.preferredSlots,
        status: 'applied',
        currentRoundNumber: 1,
        rejectedAtRound: null,
        aiMatchScore: null,
        aiScreeningSummary: null,
      })
      .returning();

    // 3. Find configured job interview rounds for this job post and initialize application interview rounds
    let configuredRounds = await tx
      .select()
      .from(jobInterviewRounds)
      .where(eq(jobInterviewRounds.jobPostId, input.jobPostId))
      .orderBy(jobInterviewRounds.roundNumber);

    // Auto-create default rounds for the job post if none were configured
    if (configuredRounds.length === 0) {
      const defaultRounds = [
        {
          jobPostId: input.jobPostId,
          roundNumber: 1,
          name: 'Screening Round',
          title: 'screening',
          durationMinutes: 30,
        },
        {
          jobPostId: input.jobPostId,
          roundNumber: 2,
          name: 'Technical Assessment',
          title: 'technical',
          durationMinutes: 60,
        },
        {
          jobPostId: input.jobPostId,
          roundNumber: 3,
          name: 'Behavioral & Leadership',
          title: 'behavioral',
          durationMinutes: 45,
        },
      ];
      configuredRounds = await tx
        .insert(jobInterviewRounds)
        .values(defaultRounds)
        .returning();
    }

    // Fetch active interviewers assigned to this job post
    const assignedInterviewers = await tx
      .select({
        interviewerId: jobPostInterviewers.interviewerId,
      })
      .from(jobPostInterviewers)
      .innerJoin(interviewers, eq(jobPostInterviewers.interviewerId, interviewers.id))
      .where(
        and(
          eq(jobPostInterviewers.jobPostId, input.jobPostId),
          eq(interviewers.isActive, true)
        )
      );

    const roundInterviewersList = configuredRounds.length > 0
      ? await tx
          .select({
            roundId: jobRoundInterviewers.roundId,
            email: jobRoundInterviewers.interviewerEmail,
            interviewerId: interviewers.id,
          })
          .from(jobRoundInterviewers)
          .leftJoin(interviewers, eq(jobRoundInterviewers.interviewerEmail, interviewers.email))
          .where(inArray(jobRoundInterviewers.roundId, configuredRounds.map((r) => r.id)))
      : [];

    const roundInterviewerMap = new Map<number, number>();
    for (const rIntr of roundInterviewersList) {
      if (rIntr.roundId && rIntr.interviewerId && !roundInterviewerMap.has(rIntr.roundId)) {
        roundInterviewerMap.set(rIntr.roundId, rIntr.interviewerId);
      }
    }

    let initialRounds: (typeof applicationInterviewRounds.$inferSelect)[] = [];

    if (configuredRounds.length > 0) {
      initialRounds = await tx
        .insert(applicationInterviewRounds)
        .values(
          configuredRounds.map((round, idx) => {
            const isAiScreening = isAiScreeningRound({
              name: round.name,
              title: round.title,
            });

            const specificInterviewerId = roundInterviewerMap.get(round.id);

            const interviewerId = isAiScreening
              ? null
              : (specificInterviewerId ??
                (assignedInterviewers.length > 0
                  ? assignedInterviewers[idx % assignedInterviewers.length].interviewerId
                  : null));

            return {
              applicationId: newApplication.id,
              roundId: round.id,
              roundNumber: round.roundNumber,
              interviewerId,
              status: 'pending' as RoundStatus,
              result: 'pending' as RoundResult,
            };
          })
        )
        .returning();
    }

    return {
      ...newApplication,
      jobPostTitle: jobPost.title,
      jobPost,
      rounds: initialRounds,
    };
  });
};

export const getAllJobApplications = async (
  filters: GetJobApplicationsFilter = {}
): Promise<PaginatedJobApplications> => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 10));
  const offset = (page - 1) * limit;

  const conditions = [];

  if (filters.orgId !== undefined) {
    conditions.push(eq(jobPosts.orgId, filters.orgId));
  }
  if (filters.jobPostId !== undefined) {
    conditions.push(eq(jobApplications.jobPostId, filters.jobPostId));
  }
  if (filters.status) {
    conditions.push(eq(jobApplications.status, filters.status));
  }
  if (filters.minAiMatchScore !== undefined) {
    conditions.push(sql`${jobApplications.aiMatchScore} >= ${filters.minAiMatchScore}`);
  }
  if (filters.search) {
    const searchPattern = `%${filters.search}%`;
    conditions.push(
      sql`(${jobApplications.name} ILIKE ${searchPattern} OR ${jobApplications.email} ILIKE ${searchPattern})`
    );
  }
  if (filters.pendingFinalDecision) {
    conditions.push(sql`${jobApplications.decidedAt} IS NULL`);
    conditions.push(
      sql`${jobApplications.status} NOT IN ('offered', 'hired', 'rejected', 'ai_rejected')`
    );
    conditions.push(
      sql`EXISTS (
        SELECT 1 FROM application_interview_rounds r
        WHERE r.application_id = ${jobApplications.id}
      )`
    );
    conditions.push(
      sql`NOT EXISTS (
        SELECT 1 FROM application_interview_rounds r
        WHERE r.application_id = ${jobApplications.id}
          AND (r.status <> 'completed' OR r.result <> 'passed')
      )`
    );
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Total count (joined with jobPosts for strict tenant isolation)
  const countQuery = db
    .select({ total: count() })
    .from(jobApplications)
    .innerJoin(jobPosts, eq(jobApplications.jobPostId, jobPosts.id));
  const [{ total }] = whereClause
    ? await countQuery.where(whereClause)
    : await countQuery;

  // Paginated data with job post title
  const dataQuery = db
    .select({
      id: jobApplications.id,
      jobPostId: jobApplications.jobPostId,
      jobPostTitle: jobPosts.title,
      name: jobApplications.name,
      email: jobApplications.email,
      phone: jobApplications.phone,
      resumeUrl: jobApplications.resumeUrl,
      currentCity: jobApplications.currentCity,
      currentSalary: jobApplications.currentSalary,
      expectedSalary: jobApplications.expectedSalary,
      experienceYears: jobApplications.experienceYears,
      portfolioUrl: jobApplications.portfolioUrl,
      linkedinUrl: jobApplications.linkedinUrl,
      status: jobApplications.status,
      currentRoundNumber: jobApplications.currentRoundNumber,
      rejectedAtRound: jobApplications.rejectedAtRound,
      aiMatchScore: jobApplications.aiMatchScore,
      aiScreeningSummary: jobApplications.aiScreeningSummary,
      preferredSlots: jobApplications.preferredSlots,
      finalDecisionNotes: jobApplications.finalDecisionNotes,
      decidedBy: jobApplications.decidedBy,
      decidedAt: jobApplications.decidedAt,
      allRoundsPassed: sql<boolean>`(
        EXISTS (
          SELECT 1 FROM application_interview_rounds r
          WHERE r.application_id = ${jobApplications.id}
        )
        AND NOT EXISTS (
          SELECT 1 FROM application_interview_rounds r
          WHERE r.application_id = ${jobApplications.id}
            AND (r.status <> 'completed' OR r.result <> 'passed')
        )
        AND ${jobApplications.decidedAt} IS NULL
        AND ${jobApplications.status} NOT IN ('offered', 'hired', 'rejected', 'ai_rejected')
      )`.as('all_rounds_passed'),
      isInterviewSchedulingPending: sql<boolean>`(
        ${jobApplications.status} IN ('interviewing', 'ai_accepted', 'accepted')
        AND ${jobApplications.decidedAt} IS NULL
        AND ${jobApplications.status} NOT IN ('offered', 'hired', 'rejected', 'ai_rejected', 'in_review')
        AND NOT EXISTS (
          SELECT 1 FROM application_interview_rounds fail_r
          WHERE fail_r.application_id = ${jobApplications.id}
            AND fail_r.result IN ('failed', 'rejected')
        )
        AND (
          NOT EXISTS (
            SELECT 1 FROM application_interview_rounds r
            WHERE r.application_id = ${jobApplications.id}
          )
          OR EXISTS (
            SELECT 1 FROM application_interview_rounds r
            WHERE r.application_id = ${jobApplications.id}
              AND r.result NOT IN ('passed', 'skipped')
              AND NOT EXISTS (
                SELECT 1 FROM application_interview_rounds earlier_r
                WHERE earlier_r.application_id = ${jobApplications.id}
                  AND earlier_r.round_number < r.round_number
                  AND earlier_r.result NOT IN ('passed', 'skipped')
              )
              AND (r.status NOT IN ('scheduled', 'in_progress') OR r.scheduled_at IS NULL)
              AND NOT EXISTS (
                SELECT 1 FROM interviews inv
                WHERE inv.application_id = ${jobApplications.id}
                  AND (inv.application_round_id = r.id OR inv.round_number = r.round_number)
                  AND inv.status IN ('scheduled', 'confirmed', 'in_progress')
              )
          )
        )
      )`.as('is_interview_scheduling_pending'),
      createdAt: jobApplications.createdAt,
      updatedAt: jobApplications.updatedAt,
    })
    .from(jobApplications)
    .leftJoin(jobPosts, eq(jobApplications.jobPostId, jobPosts.id));

  const items = whereClause
    ? await dataQuery
        .where(whereClause)
        .orderBy(desc(jobApplications.createdAt))
        .limit(limit)
        .offset(offset)
    : await dataQuery
        .orderBy(desc(jobApplications.createdAt))
        .limit(limit)
        .offset(offset);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    applications: items,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

export const getJobApplicationById = async (id: number) => {
  const [application] = await db
    .select({
      id: jobApplications.id,
      jobPostId: jobApplications.jobPostId,
      jobPostTitle: jobPosts.title,
      orgId: jobPosts.orgId,
      name: jobApplications.name,
      email: jobApplications.email,
      phone: jobApplications.phone,
      resumeUrl: jobApplications.resumeUrl,
      currentCity: jobApplications.currentCity,
      currentSalary: jobApplications.currentSalary,
      expectedSalary: jobApplications.expectedSalary,
      experienceYears: jobApplications.experienceYears,
      portfolioUrl: jobApplications.portfolioUrl,
      linkedinUrl: jobApplications.linkedinUrl,
      status: jobApplications.status,
      currentRoundNumber: jobApplications.currentRoundNumber,
      rejectedAtRound: jobApplications.rejectedAtRound,
      aiMatchScore: jobApplications.aiMatchScore,
      aiScreeningSummary: jobApplications.aiScreeningSummary,
      preferredSlots: jobApplications.preferredSlots,
      finalDecisionNotes: jobApplications.finalDecisionNotes,
      decidedBy: jobApplications.decidedBy,
      decidedAt: jobApplications.decidedAt,
      allRoundsPassed: sql<boolean>`(
        EXISTS (
          SELECT 1 FROM application_interview_rounds r
          WHERE r.application_id = ${jobApplications.id}
        )
        AND NOT EXISTS (
          SELECT 1 FROM application_interview_rounds r
          WHERE r.application_id = ${jobApplications.id}
            AND (r.status <> 'completed' OR r.result <> 'passed')
        )
        AND ${jobApplications.decidedAt} IS NULL
        AND ${jobApplications.status} NOT IN ('offered', 'hired', 'rejected', 'ai_rejected')
      )`.as('all_rounds_passed'),
      isInterviewSchedulingPending: sql<boolean>`(
        ${jobApplications.status} IN ('interviewing', 'ai_accepted', 'accepted')
        AND ${jobApplications.decidedAt} IS NULL
        AND ${jobApplications.status} NOT IN ('offered', 'hired', 'rejected', 'ai_rejected', 'in_review')
        AND NOT EXISTS (
          SELECT 1 FROM application_interview_rounds fail_r
          WHERE fail_r.application_id = ${jobApplications.id}
            AND fail_r.result IN ('failed', 'rejected')
        )
        AND (
          NOT EXISTS (
            SELECT 1 FROM application_interview_rounds r
            WHERE r.application_id = ${jobApplications.id}
          )
          OR EXISTS (
            SELECT 1 FROM application_interview_rounds r
            WHERE r.application_id = ${jobApplications.id}
              AND r.result NOT IN ('passed', 'skipped')
              AND NOT EXISTS (
                SELECT 1 FROM application_interview_rounds earlier_r
                WHERE earlier_r.application_id = ${jobApplications.id}
                  AND earlier_r.round_number < r.round_number
                  AND earlier_r.result NOT IN ('passed', 'skipped')
              )
              AND (r.status NOT IN ('scheduled', 'in_progress') OR r.scheduled_at IS NULL)
              AND NOT EXISTS (
                SELECT 1 FROM interviews inv
                WHERE inv.application_id = ${jobApplications.id}
                  AND (inv.application_round_id = r.id OR inv.round_number = r.round_number)
                  AND inv.status IN ('scheduled', 'confirmed', 'in_progress')
              )
          )
        )
      )`.as('is_interview_scheduling_pending'),
      createdAt: jobApplications.createdAt,
      updatedAt: jobApplications.updatedAt,
    })
    .from(jobApplications)
    .leftJoin(jobPosts, eq(jobApplications.jobPostId, jobPosts.id))
    .where(eq(jobApplications.id, id))
    .limit(1);

  if (!application) return null;

  // Fetch rounds for this application joined with round details and assigned interviewer
  const rounds = await db
    .select({
      id: applicationInterviewRounds.id,
      applicationId: applicationInterviewRounds.applicationId,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      interviewerId: applicationInterviewRounds.interviewerId,
      status: applicationInterviewRounds.status,
      result: applicationInterviewRounds.result,
      score: applicationInterviewRounds.score,
      scheduledAt: applicationInterviewRounds.scheduledAt,
      meetingLink: applicationInterviewRounds.meetingLink,
      completedAt: applicationInterviewRounds.completedAt,
      feedback: applicationInterviewRounds.feedback,
      createdAt: applicationInterviewRounds.createdAt,
      updatedAt: applicationInterviewRounds.updatedAt,
      roundDetails: {
        id: jobInterviewRounds.id,
        name: jobInterviewRounds.name,
        title: jobInterviewRounds.title,
        description: jobInterviewRounds.description,
        durationMinutes: jobInterviewRounds.durationMinutes,
      },
      interviewer: {
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      },
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .leftJoin(
      interviewers,
      eq(applicationInterviewRounds.interviewerId, interviewers.id)
    )
    .where(eq(applicationInterviewRounds.applicationId, id))
    .orderBy(applicationInterviewRounds.roundNumber);

  const scheduledInterviews = await db
    .select({
      id: interviews.id,
      applicationId: interviews.applicationId,
      applicationRoundId: interviews.applicationRoundId,
      jobPostId: interviews.jobPostId,
      interviewerId: interviews.interviewerId,
      roundNumber: interviews.roundNumber,
      scheduledAt: interviews.scheduledAt,
      durationMinutes: interviews.durationMinutes,
      status: interviews.status,
      candidateNotified: interviews.candidateNotified,
      interviewerNotified: interviews.interviewerNotified,
      notes: interviews.notes,
      createdAt: interviews.createdAt,
      interviewer: {
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      },
    })
    .from(interviews)
    .leftJoin(interviewers, eq(interviews.interviewerId, interviewers.id))
    .where(eq(interviews.applicationId, id))
    .orderBy(interviews.roundNumber);

  return {
    ...application,
    rounds,
    interviews: scheduledInterviews,
  };
};

export const updateJobApplication = async (
  id: number,
  input: UpdateJobApplicationInput
) => {
  const updateData: Partial<typeof jobApplications.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) updateData.name = input.name;
  if (input.email !== undefined) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const [currentApp] = await db
      .select({ id: jobApplications.id, jobPostId: jobApplications.jobPostId })
      .from(jobApplications)
      .where(eq(jobApplications.id, id))
      .limit(1);

    if (currentApp) {
      const [duplicate] = await db
        .select({ id: jobApplications.id })
        .from(jobApplications)
        .where(
          and(
            eq(jobApplications.jobPostId, currentApp.jobPostId),
            sql`LOWER(TRIM(${jobApplications.email})) = ${normalizedEmail}`,
            sql`${jobApplications.id} != ${id}`
          )
        )
        .limit(1);

      if (duplicate) {
        const error: any = new Error(
          `Another candidate application with email "${input.email.trim()}" already exists for this job position`
        );
        error.statusCode = 409;
        error.code = 'DUPLICATE_APPLICATION';
        throw error;
      }
    }
    updateData.email = normalizedEmail;
  }
  if (input.phone !== undefined) updateData.phone = input.phone;
  if (input.resumeUrl !== undefined) updateData.resumeUrl = input.resumeUrl;
  if (input.currentCity !== undefined) updateData.currentCity = input.currentCity;
  if (input.currentSalary !== undefined) updateData.currentSalary = input.currentSalary;
  if (input.expectedSalary !== undefined) updateData.expectedSalary = input.expectedSalary;
  if (input.experienceYears !== undefined) updateData.experienceYears = input.experienceYears;
  if (input.portfolioUrl !== undefined) updateData.portfolioUrl = input.portfolioUrl;
  if (input.linkedinUrl !== undefined) updateData.linkedinUrl = input.linkedinUrl;
  if (input.preferredSlots !== undefined) updateData.preferredSlots = input.preferredSlots;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.currentRoundNumber !== undefined) updateData.currentRoundNumber = input.currentRoundNumber;
  if (input.rejectedAtRound !== undefined) updateData.rejectedAtRound = input.rejectedAtRound;
  if (input.aiMatchScore !== undefined) updateData.aiMatchScore = input.aiMatchScore;
  if (input.aiScreeningSummary !== undefined) updateData.aiScreeningSummary = input.aiScreeningSummary;

  const [updated] = await db
    .update(jobApplications)
    .set(updateData)
    .where(eq(jobApplications.id, id))
    .returning();

  if (input.status === 'rejected' || input.status === 'ai_rejected') {
    await autoCancelScheduledInterviewsForApplication(
      id,
      `Candidate application status updated to ${input.status}`
    );
  }

  return updated;
};

export const deleteJobApplication = async (id: number) => {
  const [deleted] = await db
    .delete(jobApplications)
    .where(eq(jobApplications.id, id))
    .returning();

  return deleted;
};

export const saveAiScreeningResult = async (input: SaveAiScreeningResultInput) => {
  const txResult = await db.transaction(async (tx) => {
    // 1. Verify application exists
    const [application] = await tx
      .select()
      .from(jobApplications)
      .where(eq(jobApplications.id, input.applicationId))
      .limit(1);

    if (!application) {
      throw new Error(`Job application with ID ${input.applicationId} does not exist`);
    }

    // 2. Determine workflow status progression
    const isRejected = input.status === 'ai_rejected' || input.status === 'rejected';
    const isAccepted = input.status === 'ai_accepted' || input.status === 'accepted';

    // Fetch Round 1 along with its job interview round definition to check if it's an AI screening round
    const [firstRound] = await tx
      .select({
        id: applicationInterviewRounds.id,
        roundId: applicationInterviewRounds.roundId,
        roundNumber: applicationInterviewRounds.roundNumber,
        status: applicationInterviewRounds.status,
        roundName: jobInterviewRounds.name,
        roundTitle: jobInterviewRounds.title,
      })
      .from(applicationInterviewRounds)
      .leftJoin(
        jobInterviewRounds,
        eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
      )
      .where(
        and(
          eq(applicationInterviewRounds.applicationId, input.applicationId),
          eq(applicationInterviewRounds.roundNumber, 1)
        )
      )
      .limit(1);

    const round1IsAiScreening = firstRound
      ? isAiScreeningRound({ name: firstRound.roundName, title: firstRound.roundTitle })
      : false;

    // If Round 1 is an explicit AI screening round, advancing means currentRoundNumber = 2.
    // If Round 1 is a human interview (e.g. Technical Assessment), the candidate begins interviews at Round 1!
    let nextRoundNumber = application.currentRoundNumber || 1;
    if (isAccepted) {
      nextRoundNumber = round1IsAiScreening ? 2 : 1;
    }

    const [updatedApplication] = await tx
      .update(jobApplications)
      .set({
        aiMatchScore: input.aiMatchScore,
        aiScreeningSummary: input.aiScreeningSummary,
        status: input.status,
        rejectedAtRound: isRejected ? (round1IsAiScreening ? 1 : null) : null,
        currentRoundNumber: nextRoundNumber,
        updatedAt: new Date(),
      })
      .where(eq(jobApplications.id, input.applicationId))
      .returning();

    // 3. ONLY update Round 1 in application_interview_rounds if it was configured as an AI screening round
    let updatedRound = null;
    if (firstRound && round1IsAiScreening) {
      let score: RoundScore = 'Average';
      const numScore = input.aiMatchScore;
      if (numScore <= 3 || (numScore <= 30 && numScore > 10)) {
        score = 'Poor';
      } else if (numScore >= 8 || numScore >= 80) {
        score = 'Excellent';
      } else if (numScore >= 6 || numScore >= 60) {
        score = 'Good';
      } else {
        score = 'Average';
      }

      const result: RoundResult = isAccepted ? 'passed' : isRejected ? 'failed' : 'pending';

      const [roundRes] = await tx
        .update(applicationInterviewRounds)
        .set({
          status: 'completed',
          result,
          score,
          feedback: input.aiScreeningSummary,
          completedAt: new Date(),
          updatedAt: new Date(),
        })
        .where(eq(applicationInterviewRounds.id, firstRound.id))
        .returning();

      updatedRound = roundRes;
    }

    // 4. Automatically schedule the first-round interview ONLY when screening status is ai_accepted or accepted
    const schedulingResult = isAccepted
      ? await scheduleFirstRoundInterview(tx, {
          applicationId: application.id,
          jobPostId: application.jobPostId,
          preferredSlots: application.preferredSlots,
        })
      : {
          scheduled: false,
          newlyScheduled: false,
          status: 'not_applicable' as const,
          message: 'Interview scheduling is only triggered for ai_accepted or accepted applications',
          interview: null,
          interviewer: null,
          round: null,
          jobTitle: '',
        };

    // If AI screening rejected candidate, auto-cancel any scheduled interviews
    if (isRejected) {
      await autoCancelScheduledInterviewsForApplication(
        input.applicationId,
        'AI Screening rejected',
        tx
      );
    }

    return {
      application: updatedApplication,
      screeningRound: updatedRound,
      matchedSkills: input.matchedSkills || [],
      missingSkills: input.missingSkills || [],
      schedulingResult,
    };
  });

  const { schedulingResult } = txResult;
  let notifications: {
    candidateNotified: boolean;
    interviewerNotified: boolean;
    candidateEmailResult?: any;
    interviewerEmailResult?: any;
  } | null = null;

  // 5. Send confirmation emails after transaction commits when newly scheduled
  if (
    schedulingResult.newlyScheduled &&
    schedulingResult.interview &&
    schedulingResult.interviewer &&
    schedulingResult.round
  ) {
    try {
      let calendarSummary: any = null;
      try {
        calendarSummary = await syncInterviewCalendarEvents(schedulingResult.interview.id);
      } catch (calErr) {
        console.warn('[saveAiScreeningResult] Calendar sync warning:', calErr);
      }

      const feedbackToken = generateInterviewFeedbackToken({
        interviewId: schedulingResult.interview.id,
        interviewerId: schedulingResult.interviewer.id,
        interviewerEmail: schedulingResult.interviewer.email,
      });
      const feedbackUrl = `${config.frontendUrl}/interviews/${schedulingResult.interview.id}/feedback?token=${encodeURIComponent(feedbackToken)}`;

      const emailResults = await sendInterviewConfirmationEmails({
        candidateName: txResult.application.name,
        candidateEmail: txResult.application.email,
        interviewerName: schedulingResult.interviewer.name,
        interviewerEmail: schedulingResult.interviewer.email,
        jobTitle: schedulingResult.jobTitle,
        roundName: schedulingResult.round.name,
        roundNumber: schedulingResult.round.roundNumber,
        scheduledAt: schedulingResult.interview.scheduledAt,
        durationMinutes: schedulingResult.round.durationMinutes,
        status: schedulingResult.interview.status,
        feedbackUrl,
        meetingLink: calendarSummary?.meetingLink,
        googleCalendarUrl: calendarSummary?.webLinks?.googleAddUrl,
        outlookCalendarUrl: calendarSummary?.webLinks?.outlookAddUrl,
        office365CalendarUrl: calendarSummary?.webLinks?.office365AddUrl,
        icsData: calendarSummary?.icsData,
      });

      const candidateNotified = emailResults.candidate.sent;
      const interviewerNotified = emailResults.interviewer.sent;

      const [updatedInterview] = await db
        .update(interviews)
        .set({
          candidateNotified,
          interviewerNotified,
          updatedAt: new Date(),
        })
        .where(eq(interviews.id, schedulingResult.interview.id))
        .returning();

      if (updatedInterview) {
        schedulingResult.interview = updatedInterview;
      }

      notifications = {
        candidateNotified,
        interviewerNotified,
        candidateEmailResult: emailResults.candidate,
        interviewerEmailResult: emailResults.interviewer,
      };
    } catch (emailErr) {
      console.error('[saveAiScreeningResult] Failed to send confirmation emails:', emailErr);
      notifications = {
        candidateNotified: false,
        interviewerNotified: false,
      };
    }
  }

  return {
    application: txResult.application,
    screeningRound: txResult.screeningRound,
    matchedSkills: txResult.matchedSkills,
    missingSkills: txResult.missingSkills,
    scheduledInterview: schedulingResult.interview
      ? {
          ...schedulingResult.interview,
          interviewer: schedulingResult.interviewer,
          round: schedulingResult.round,
        }
      : null,
    schedulingStatus: schedulingResult.status,
    schedulingMessage: schedulingResult.message,
    notifications,
  };
};

export const getApplicationInterviewRounds = async (applicationId: number) => {
  const rows = await db
    .select({
      id: applicationInterviewRounds.id,
      applicationId: applicationInterviewRounds.applicationId,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      interviewerId: applicationInterviewRounds.interviewerId,
      status: applicationInterviewRounds.status,
      result: applicationInterviewRounds.result,
      score: applicationInterviewRounds.score,
      scheduledAt: applicationInterviewRounds.scheduledAt,
      meetingLink: applicationInterviewRounds.meetingLink,
      completedAt: applicationInterviewRounds.completedAt,
      feedback: applicationInterviewRounds.feedback,
      createdAt: applicationInterviewRounds.createdAt,
      updatedAt: applicationInterviewRounds.updatedAt,
      roundDetails: {
        id: jobInterviewRounds.id,
        name: jobInterviewRounds.name,
        title: jobInterviewRounds.title,
        description: jobInterviewRounds.description,
        durationMinutes: jobInterviewRounds.durationMinutes,
      },
      interviewer: {
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      },
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .leftJoin(
      interviewers,
      eq(applicationInterviewRounds.interviewerId, interviewers.id)
    )
    .where(eq(applicationInterviewRounds.applicationId, applicationId))
    .orderBy(applicationInterviewRounds.roundNumber);

  return rows.map((r) => ({
    ...r,
    meetingLink: sanitizeMeetingLink(r.meetingLink, {
      id: r.id,
      jobTitle: r.roundDetails?.name || 'interview',
    }),
  }));
};

export const getApplicationInterviewRoundById = async (roundId: number) => {
  const [round] = await db
    .select({
      id: applicationInterviewRounds.id,
      applicationId: applicationInterviewRounds.applicationId,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      interviewerId: applicationInterviewRounds.interviewerId,
      status: applicationInterviewRounds.status,
      result: applicationInterviewRounds.result,
      score: applicationInterviewRounds.score,
      scheduledAt: applicationInterviewRounds.scheduledAt,
      meetingLink: applicationInterviewRounds.meetingLink,
      completedAt: applicationInterviewRounds.completedAt,
      feedback: applicationInterviewRounds.feedback,
      createdAt: applicationInterviewRounds.createdAt,
      updatedAt: applicationInterviewRounds.updatedAt,
      roundDetails: {
        id: jobInterviewRounds.id,
        name: jobInterviewRounds.name,
        title: jobInterviewRounds.title,
        description: jobInterviewRounds.description,
        durationMinutes: jobInterviewRounds.durationMinutes,
      },
      interviewer: {
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      },
      application: {
        id: jobApplications.id,
        name: jobApplications.name,
        email: jobApplications.email,
        jobPostId: jobApplications.jobPostId,
        orgId: jobPosts.orgId,
        status: jobApplications.status,
      },
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .leftJoin(
      interviewers,
      eq(applicationInterviewRounds.interviewerId, interviewers.id)
    )
    .leftJoin(
      jobApplications,
      eq(applicationInterviewRounds.applicationId, jobApplications.id)
    )
    .leftJoin(
      jobPosts,
      eq(jobApplications.jobPostId, jobPosts.id)
    )
    .where(eq(applicationInterviewRounds.id, roundId))
    .limit(1);

  if (round) {
    round.meetingLink = sanitizeMeetingLink(round.meetingLink, {
      id: round.id,
      jobTitle: round.roundDetails?.name || 'interview',
    });
  }

  return round || null;
};

export const createApplicationInterviewRound = async (
  input: CreateApplicationInterviewRoundInput
) => {
  const result = await db.transaction(async (tx) => {
    // 1. Fetch application to get jobPostId
    const [application] = await tx
      .select({ id: jobApplications.id, jobPostId: jobApplications.jobPostId })
      .from(jobApplications)
      .where(eq(jobApplications.id, input.applicationId))
      .limit(1);

    if (!application) {
      throw new Error(`Job application with ID ${input.applicationId} not found`);
    }

    const roundNumber = input.roundNumber ?? 1;
    let targetRoundId = input.roundId;

    // 2. Validate or resolve roundId from jobInterviewRounds to satisfy foreign key
    if (targetRoundId) {
      const [existingRound] = await tx
        .select({ id: jobInterviewRounds.id })
        .from(jobInterviewRounds)
        .where(
          and(
            eq(jobInterviewRounds.id, targetRoundId),
            eq(jobInterviewRounds.jobPostId, application.jobPostId)
          )
        )
        .limit(1);

      if (!existingRound) {
        // If the specified roundId doesn't exist for this job post, check by roundNumber
        const [matchingRoundNumber] = await tx
          .select({ id: jobInterviewRounds.id })
          .from(jobInterviewRounds)
          .where(
            and(
              eq(jobInterviewRounds.jobPostId, application.jobPostId),
              eq(jobInterviewRounds.roundNumber, roundNumber)
            )
          )
          .limit(1);

        if (matchingRoundNumber) {
          targetRoundId = matchingRoundNumber.id;
        } else {
          // Auto-create round in jobInterviewRounds to satisfy foreign key
          const [newJobRound] = await tx
            .insert(jobInterviewRounds)
            .values({
              jobPostId: application.jobPostId,
              roundNumber,
              name: input.name || `Interview Round ${roundNumber}`,
              title: 'technical',
              durationMinutes: 45,
            })
            .returning();
          targetRoundId = newJobRound.id;
        }
      }
    } else {
      // roundId was not provided; check if one exists for roundNumber
      const [existingJobRound] = await tx
        .select({ id: jobInterviewRounds.id })
        .from(jobInterviewRounds)
        .where(
          and(
            eq(jobInterviewRounds.jobPostId, application.jobPostId),
            eq(jobInterviewRounds.roundNumber, roundNumber)
          )
        )
        .limit(1);

      if (existingJobRound) {
        targetRoundId = existingJobRound.id;
      } else {
        const [newJobRound] = await tx
          .insert(jobInterviewRounds)
          .values({
            jobPostId: application.jobPostId,
            roundNumber,
            name: input.name || `Interview Round ${roundNumber}`,
            title: 'technical',
            durationMinutes: 45,
          })
          .returning();
        targetRoundId = newJobRound.id;
      }
    }

    let assignedInterviewerId = input.interviewerId ?? null;
    if (!assignedInterviewerId && input.status === 'scheduled') {
      const [jobInterviewer] = await tx
        .select({ interviewerId: jobPostInterviewers.interviewerId })
        .from(jobPostInterviewers)
        .where(eq(jobPostInterviewers.jobPostId, application.jobPostId))
        .limit(1);
      if (jobInterviewer) {
        assignedInterviewerId = jobInterviewer.interviewerId;
      } else {
        const [anyInterviewer] = await tx
          .select({ id: interviewers.id })
          .from(interviewers)
          .where(eq(interviewers.isActive, true))
          .limit(1);
        if (anyInterviewer) {
          assignedInterviewerId = anyInterviewer.id;
        }
      }
    }

    const [newRound] = await tx
      .insert(applicationInterviewRounds)
      .values({
        applicationId: input.applicationId,
        roundId: targetRoundId,
        roundNumber,
        interviewerId: assignedInterviewerId,
        status: input.status || 'pending',
        result: input.result || 'pending',
        score: input.score ?? null,
        scheduledAt: input.scheduledAt ?? null,
        completedAt: input.completedAt ?? null,
        feedback: input.feedback ?? null,
      })
      .returning();

    let createdInterview: any = null;
    if (newRound.status === 'scheduled' && newRound.scheduledAt && assignedInterviewerId) {
      const [roundDef] = await tx
        .select({
          durationMinutes: jobInterviewRounds.durationMinutes,
          name: jobInterviewRounds.name,
        })
        .from(jobInterviewRounds)
        .where(eq(jobInterviewRounds.id, targetRoundId))
        .limit(1);

      const [newInterview] = await tx
        .insert(interviews)
        .values({
          applicationId: input.applicationId,
          applicationRoundId: newRound.id,
          jobPostId: application.jobPostId,
          interviewerId: assignedInterviewerId,
          roundNumber,
          scheduledAt: newRound.scheduledAt,
          durationMinutes: roundDef?.durationMinutes || 60,
          status: 'scheduled',
          candidateNotified: false,
          interviewerNotified: false,
          notes: `Manually scheduled for ${roundDef?.name || `Round ${roundNumber}`}`,
        })
        .returning();
      createdInterview = newInterview;
    }

    return {
      newRound,
      createdInterview,
    };
  });

  if (result.createdInterview && result.newRound.status === 'scheduled' && result.newRound.scheduledAt) {
    try {
      let calendarSummary: any = null;
      try {
        calendarSummary = await syncInterviewCalendarEvents(result.createdInterview.id);
      } catch (calErr) {
        console.warn('[createApplicationInterviewRound] Calendar sync warning:', calErr);
      }

      const details = await getInterviewFullDetails(result.createdInterview.id);
      if (details) {
        const feedbackToken = generateInterviewFeedbackToken({
          interviewId: details.interview.id,
          interviewerId: details.interviewer.id,
          interviewerEmail: details.interviewer.email,
        });
        const feedbackUrl = `${config.frontendUrl}/interviews/${details.interview.id}/feedback?token=${encodeURIComponent(feedbackToken)}`;

        const emailResults = await sendInterviewConfirmationEmails({
          candidateName: details.candidate.name,
          candidateEmail: details.candidate.email,
          interviewerName: details.interviewer.name,
          interviewerEmail: details.interviewer.email,
          jobTitle: details.jobPost.title,
          roundName: details.roundName,
          roundNumber: details.interview.roundNumber,
          scheduledAt: details.interview.scheduledAt,
          durationMinutes: details.interview.durationMinutes,
          status: details.interview.status,
          feedbackUrl,
          meetingLink: calendarSummary?.meetingLink,
          googleCalendarUrl: calendarSummary?.webLinks?.googleAddUrl,
          outlookCalendarUrl: calendarSummary?.webLinks?.outlookAddUrl,
          office365CalendarUrl: calendarSummary?.webLinks?.office365AddUrl,
          icsData: calendarSummary?.icsData,
          isRescheduled: false,
        });

        await db
          .update(interviews)
          .set({
            candidateNotified: emailResults.candidate.sent,
            interviewerNotified: emailResults.interviewer.sent,
            updatedAt: new Date(),
          })
          .where(eq(interviews.id, result.createdInterview.id));
      }
    } catch (err) {
      console.error('[createApplicationInterviewRound] Notification error:', err);
    }
  }

  return result.newRound;
};

export const updateApplicationInterviewRound = async (
  roundId: number,
  input: UpdateApplicationInterviewRoundInput
) => {
  const result = await db.transaction(async (tx) => {
    // 1. Fetch current round
    const [currentRound] = await tx
      .select()
      .from(applicationInterviewRounds)
      .where(eq(applicationInterviewRounds.id, roundId))
      .limit(1);

    if (!currentRound) {
      throw new Error(`Interview round with ID ${roundId} not found`);
    }

    const prevScheduledAt = currentRound.scheduledAt
      ? new Date(currentRound.scheduledAt).getTime()
      : null;
    const prevStatus = currentRound.status;
    const newScheduledAt =
      input.scheduledAt !== undefined
        ? input.scheduledAt
          ? new Date(input.scheduledAt).getTime()
          : null
        : prevScheduledAt;
    const newStatus = input.status !== undefined ? input.status : prevStatus;

    const isRescheduled =
      prevScheduledAt !== null &&
      newScheduledAt !== null &&
      prevScheduledAt !== newScheduledAt;
    const isNewlyScheduled =
      prevScheduledAt === null && newScheduledAt !== null && newStatus === 'scheduled';
    const statusChangedToScheduled =
      prevStatus !== 'scheduled' && newStatus === 'scheduled' && newScheduledAt !== null;
    const shouldNotify =
      (isRescheduled || isNewlyScheduled || statusChangedToScheduled) &&
      newStatus === 'scheduled' &&
      newScheduledAt !== null;

    const updateData: Partial<typeof applicationInterviewRounds.$inferInsert> = {
      updatedAt: new Date(),
    };

    if (input.interviewerId !== undefined) updateData.interviewerId = input.interviewerId;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.result !== undefined) updateData.result = input.result;
    if (input.score !== undefined) updateData.score = input.score;
    if (input.scheduledAt !== undefined) updateData.scheduledAt = input.scheduledAt;
    if (input.completedAt !== undefined) updateData.completedAt = input.completedAt;
    if (input.feedback !== undefined) updateData.feedback = input.feedback;

    // 2. Update the round
    const [updatedRound] = await tx
      .update(applicationInterviewRounds)
      .set(updateData)
      .where(eq(applicationInterviewRounds.id, roundId))
      .returning();

    // Sync corresponding interview record if present
    const [existingInterview] = await tx
      .select()
      .from(interviews)
      .where(eq(interviews.applicationRoundId, roundId))
      .limit(1);

    let linkedInterviewId: number | null = existingInterview?.id ?? null;

    if (existingInterview) {
      const interviewUpdateData: Partial<typeof interviews.$inferInsert> = {
        updatedAt: new Date(),
      };
      if (input.interviewerId !== undefined && input.interviewerId !== null) {
        interviewUpdateData.interviewerId = input.interviewerId;
      }
      if (input.status !== undefined) interviewUpdateData.status = input.status;
      if (input.result !== undefined) interviewUpdateData.result = input.result;
      if (input.score !== undefined) interviewUpdateData.score = input.score;
      if (input.scheduledAt !== undefined && input.scheduledAt !== null) {
        interviewUpdateData.scheduledAt = input.scheduledAt;
      }
      if (input.completedAt !== undefined) interviewUpdateData.completedAt = input.completedAt;
      if (input.feedback !== undefined) interviewUpdateData.feedback = input.feedback;

      await tx
        .update(interviews)
        .set(interviewUpdateData)
        .where(eq(interviews.id, existingInterview.id));
    } else if (updatedRound.status === 'scheduled' && updatedRound.scheduledAt) {
      // If an interview record did not exist yet, create one
      const [application] = await tx
        .select({ jobPostId: jobApplications.jobPostId })
        .from(jobApplications)
        .where(eq(jobApplications.id, updatedRound.applicationId))
        .limit(1);

      let assignedInterviewerId = updatedRound.interviewerId ?? input.interviewerId ?? null;
      if (!assignedInterviewerId && application) {
        const [jobInterviewer] = await tx
          .select({ interviewerId: jobPostInterviewers.interviewerId })
          .from(jobPostInterviewers)
          .where(eq(jobPostInterviewers.jobPostId, application.jobPostId))
          .limit(1);
        if (jobInterviewer) {
          assignedInterviewerId = jobInterviewer.interviewerId;
        }
      }

      if (assignedInterviewerId && application) {
        if (!updatedRound.interviewerId) {
          await tx
            .update(applicationInterviewRounds)
            .set({ interviewerId: assignedInterviewerId })
            .where(eq(applicationInterviewRounds.id, roundId));
        }

        const [roundDef] = await tx
          .select({
            durationMinutes: jobInterviewRounds.durationMinutes,
            name: jobInterviewRounds.name,
          })
          .from(jobInterviewRounds)
          .where(eq(jobInterviewRounds.id, updatedRound.roundId))
          .limit(1);

        const [newInterview] = await tx
          .insert(interviews)
          .values({
            applicationId: updatedRound.applicationId,
            applicationRoundId: roundId,
            jobPostId: application.jobPostId,
            interviewerId: assignedInterviewerId,
            roundNumber: updatedRound.roundNumber,
            scheduledAt: updatedRound.scheduledAt,
            durationMinutes: roundDef?.durationMinutes || 60,
            status: 'scheduled',
            candidateNotified: false,
            interviewerNotified: false,
            notes: `Manually scheduled for ${roundDef?.name || `Round ${updatedRound.roundNumber}`}`,
          })
          .returning();

        linkedInterviewId = newInterview.id;
      }
    }

    // 3. Intelligent ATS workflow progression
    let newResult = input.result ?? currentRound.result;

    if ((!newResult || newResult === 'pending') && (input.score || input.status === 'completed')) {
      newResult = input.score === 'Poor' ? 'failed' : 'passed';
      await tx
        .update(applicationInterviewRounds)
        .set({ result: newResult })
        .where(eq(applicationInterviewRounds.id, roundId));
      if (existingInterview) {
        await tx
          .update(interviews)
          .set({ result: newResult })
          .where(eq(interviews.id, existingInterview.id));
      }
    }

    if (newResult === 'passed' || newResult === 'skipped') {
      // Find all rounds for this application to see if there's a next round
      const allRounds = await tx
        .select()
        .from(applicationInterviewRounds)
        .where(eq(applicationInterviewRounds.applicationId, currentRound.applicationId))
        .orderBy(applicationInterviewRounds.roundNumber);

      const nextRound = allRounds.find((r) => r.roundNumber > currentRound.roundNumber);

      if (nextRound) {
        await tx
          .update(jobApplications)
          .set({
            currentRoundNumber: nextRound.roundNumber,
            status: 'interviewing',
            updatedAt: new Date(),
          })
          .where(eq(jobApplications.id, currentRound.applicationId));
      } else {
        await tx
          .update(jobApplications)
          .set({
            status: 'in_review',
            updatedAt: new Date(),
          })
          .where(eq(jobApplications.id, currentRound.applicationId));
      }
    } else if (newResult === 'failed' || newResult === 'rejected') {
      await tx
        .update(jobApplications)
        .set({
          status: 'rejected',
          rejectedAtRound: currentRound.roundNumber,
          updatedAt: new Date(),
        })
        .where(eq(jobApplications.id, currentRound.applicationId));

      await autoCancelScheduledInterviewsForApplication(
        currentRound.applicationId,
        `Interview round ${currentRound.roundNumber} resulted in ${newResult}`,
        tx
      );
    }

    return {
      updatedRound,
      linkedInterviewId,
      shouldNotify,
      isRescheduled,
    };
  });

  // Background calendar sync / email notifications / cancellation
  try {
    const { updatedRound, linkedInterviewId, shouldNotify, isRescheduled } = result;

    if (linkedInterviewId) {
      if (updatedRound.status === 'scheduled' && updatedRound.scheduledAt) {
        let calendarSummary: any = null;
        try {
          calendarSummary = await syncInterviewCalendarEvents(linkedInterviewId);
        } catch (calErr) {
          console.warn('[updateApplicationInterviewRound] Calendar sync warning:', calErr);
        }

        if (shouldNotify) {
          try {
            const details = await getInterviewFullDetails(linkedInterviewId);
            if (details) {
              const feedbackToken = generateInterviewFeedbackToken({
                interviewId: details.interview.id,
                interviewerId: details.interviewer.id,
                interviewerEmail: details.interviewer.email,
              });
              const feedbackUrl = `${config.frontendUrl}/interviews/${details.interview.id}/feedback?token=${encodeURIComponent(feedbackToken)}`;

              const emailResults = await sendInterviewConfirmationEmails({
                candidateName: details.candidate.name,
                candidateEmail: details.candidate.email,
                interviewerName: details.interviewer.name,
                interviewerEmail: details.interviewer.email,
                jobTitle: details.jobPost.title,
                roundName: details.roundName,
                roundNumber: details.interview.roundNumber,
                scheduledAt: details.interview.scheduledAt,
                durationMinutes: details.interview.durationMinutes,
                status: details.interview.status,
                feedbackUrl,
                meetingLink: calendarSummary?.meetingLink,
                googleCalendarUrl: calendarSummary?.webLinks?.googleAddUrl,
                outlookCalendarUrl: calendarSummary?.webLinks?.outlookAddUrl,
                office365CalendarUrl: calendarSummary?.webLinks?.office365AddUrl,
                icsData: calendarSummary?.icsData,
                isRescheduled,
              });

              await db
                .update(interviews)
                .set({
                  candidateNotified: emailResults.candidate.sent,
                  interviewerNotified: emailResults.interviewer.sent,
                  updatedAt: new Date(),
                })
                .where(eq(interviews.id, linkedInterviewId));
            }
          } catch (emailErr) {
            console.error('[updateApplicationInterviewRound] Failed to send confirmation/reschedule email:', emailErr);
          }
        }
      } else if (updatedRound.status === 'cancelled') {
        cancelInterviewCalendarEvents(linkedInterviewId).catch((err) =>
          console.warn('[updateApplicationInterviewRound] Calendar cancel warning:', err)
        );
      }
    }
  } catch (_e) {
    // Non-blocking
  }

  return result.updatedRound;
};

export const deleteApplicationInterviewRound = async (roundId: number) => {
  const [deleted] = await db
    .delete(applicationInterviewRounds)
    .where(eq(applicationInterviewRounds.id, roundId))
    .returning();

  return deleted;
};

export type FinalCandidateDecision = 'selected' | 'offered' | 'hired' | 'rejected';

export interface FinalizeCandidateDecisionInput {
  applicationId: number;
  decision: FinalCandidateDecision;
  notes?: string | null;
  decidedByUserId: number;
  decidedByEmail: string;
}

export const finalizeCandidateDecision = async (
  input: FinalizeCandidateDecisionInput
) => {
  const txResult = await db.transaction(async (tx) => {
    const [application] = await tx
      .select()
      .from(jobApplications)
      .where(eq(jobApplications.id, input.applicationId))
      .limit(1);

    if (!application) {
      throw new Error(`Job application with ID ${input.applicationId} does not exist`);
    }

    const [jobPost] = await tx
      .select({
        id: jobPosts.id,
        title: jobPosts.title,
        orgId: jobPosts.orgId,
        userId: jobPosts.userId,
      })
      .from(jobPosts)
      .where(eq(jobPosts.id, application.jobPostId))
      .limit(1);

    if (!jobPost) {
      throw new Error(`Job post with ID ${application.jobPostId} does not exist`);
    }

    const canDecide =
      jobPost.userId === input.decidedByUserId ||
      (await isOrgAdmin(input.decidedByUserId, jobPost.orgId));

    if (!canDecide) {
      throw new Error(
        'Forbidden: Only an organization admin/owner or job post owner can finalize a candidate decision'
      );
    }

    const rounds = await tx
      .select()
      .from(applicationInterviewRounds)
      .where(eq(applicationInterviewRounds.applicationId, input.applicationId))
      .orderBy(applicationInterviewRounds.roundNumber);

    const targetStatus: 'offered' | 'hired' | 'rejected' =
      input.decision === 'selected' ? 'offered' : input.decision;

    // Auto-cancel all scheduled interviews for candidate upon finalized decision
    const cancelledInterviewIds = await autoCancelScheduledInterviewsForApplication(
      input.applicationId,
      `Candidate decision finalized as ${targetStatus}`,
      tx
    );

    const decidedAt = new Date();

    const [updatedApplication] = await tx
      .update(jobApplications)
      .set({
        status: targetStatus,
        finalDecisionNotes: input.notes ?? null,
        decidedBy: input.decidedByEmail.trim().toLowerCase(),
        decidedAt,
        rejectedAtRound:
          targetStatus === 'rejected'
            ? application.rejectedAtRound ?? application.currentRoundNumber ?? null
            : null,
        updatedAt: decidedAt,
      })
      .where(eq(jobApplications.id, input.applicationId))
      .returning();

    return {
      application: updatedApplication,
      jobTitle: jobPost.title,
      rounds,
      targetStatus,
      cancelledInterviewIds,
    };
  });

  // Send candidate notification email asynchronously so slow SMTP does not delay the API response
  sendCandidateDecisionEmail({
    candidateName: txResult.application.name,
    candidateEmail: txResult.application.email,
    jobTitle: txResult.jobTitle,
    decisionStatus: txResult.targetStatus,
    notes: input.notes ?? null,
  }).catch((err) => {
    console.error('[finalizeCandidateDecision] Failed to send decision email:', err);
  });

  return {
    application: txResult.application,
    rounds: txResult.rounds,
    notification: { queued: true },
  };
};
