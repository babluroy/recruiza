import { eq, and, ilike, desc, count, sql } from 'drizzle-orm';
import {
  db,
  jobApplications,
  applicationInterviewRounds,
  jobPosts,
  jobInterviewRounds,
} from '../db_schemas';

export const APPLICATION_STATUSES = [
  'applied',
  'screening',
  'in_review',
  'interviewing',
  'offered',
  'hired',
  'rejected',
  'ai_rejected',
  'ai_in_progress',
  'manual_review_needed',
  'ai_accepted',
] as const;

export const ROUND_STATUSES = [
  'pending',
  'scheduled',
  'in_progress',
  'completed',
  'cancelled',
] as const;

export const ROUND_RESULTS = [
  'pending',
  'passed',
  'failed',
  'rejected',
  'skipped',
] as const;

export const ROUND_SCORES = ['Poor', 'Average', 'Good', 'Excellent'] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type RoundStatus = (typeof ROUND_STATUSES)[number];
export type RoundResult = (typeof ROUND_RESULTS)[number];
export type RoundScore = (typeof ROUND_SCORES)[number];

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
  jobPostId?: number;
  status?: ApplicationStatus;
  search?: string;
  minAiMatchScore?: number;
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
  status?: RoundStatus;
  result?: RoundResult;
  score?: RoundScore | null;
  scheduledAt?: Date | null;
  completedAt?: Date | null;
  feedback?: string | null;
}

export interface UpdateApplicationInterviewRoundInput {
  status?: RoundStatus;
  result?: RoundResult;
  score?: RoundScore | null;
  scheduledAt?: Date | null;
  completedAt?: Date | null;
  feedback?: string | null;
}

// ----------------------------------------------------
// JOB APPLICATION SERVICES
// ----------------------------------------------------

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
      })
      .from(jobPosts)
      .where(eq(jobPosts.id, input.jobPostId))
      .limit(1);

    if (!jobPost) {
      throw new Error(`Job post with ID ${input.jobPostId} does not exist`);
    }

    // 2. Insert application with safe defaults (status, AI score, summary, and round progress cannot be tampered on creation)
    const [newApplication] = await tx
      .insert(jobApplications)
      .values({
        jobPostId: input.jobPostId,
        name: input.name,
        email: input.email,
        phone: input.phone ?? null,
        resumeUrl: input.resumeUrl,
        currentCity: input.currentCity ?? null,
        currentSalary: input.currentSalary ?? null,
        expectedSalary: input.expectedSalary ?? null,
        experienceYears: input.experienceYears ?? null,
        portfolioUrl: input.portfolioUrl ?? null,
        linkedinUrl: input.linkedinUrl ?? null,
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

    let initialRounds: (typeof applicationInterviewRounds.$inferSelect)[] = [];

    if (configuredRounds.length > 0) {
      initialRounds = await tx
        .insert(applicationInterviewRounds)
        .values(
          configuredRounds.map((round) => ({
            applicationId: newApplication.id,
            roundId: round.id,
            roundNumber: round.roundNumber,
            status: 'pending' as RoundStatus,
            result: 'pending' as RoundResult,
          }))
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

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Total count
  const countQuery = db.select({ total: count() }).from(jobApplications);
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
      createdAt: jobApplications.createdAt,
      updatedAt: jobApplications.updatedAt,
    })
    .from(jobApplications)
    .leftJoin(jobPosts, eq(jobApplications.jobPostId, jobPosts.id))
    .where(eq(jobApplications.id, id))
    .limit(1);

  if (!application) return null;

  // Fetch rounds for this application joined with round details
  const rounds = await db
    .select({
      id: applicationInterviewRounds.id,
      applicationId: applicationInterviewRounds.applicationId,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      status: applicationInterviewRounds.status,
      result: applicationInterviewRounds.result,
      score: applicationInterviewRounds.score,
      scheduledAt: applicationInterviewRounds.scheduledAt,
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
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .where(eq(applicationInterviewRounds.applicationId, id))
    .orderBy(applicationInterviewRounds.roundNumber);

  return {
    ...application,
    rounds,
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
  if (input.email !== undefined) updateData.email = input.email;
  if (input.phone !== undefined) updateData.phone = input.phone;
  if (input.resumeUrl !== undefined) updateData.resumeUrl = input.resumeUrl;
  if (input.currentCity !== undefined) updateData.currentCity = input.currentCity;
  if (input.currentSalary !== undefined) updateData.currentSalary = input.currentSalary;
  if (input.expectedSalary !== undefined) updateData.expectedSalary = input.expectedSalary;
  if (input.experienceYears !== undefined) updateData.experienceYears = input.experienceYears;
  if (input.portfolioUrl !== undefined) updateData.portfolioUrl = input.portfolioUrl;
  if (input.linkedinUrl !== undefined) updateData.linkedinUrl = input.linkedinUrl;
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
  return await db.transaction(async (tx) => {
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
    const isRejected = input.status === 'ai_rejected';
    const isAccepted = input.status === 'ai_accepted';

    const [updatedApplication] = await tx
      .update(jobApplications)
      .set({
        aiMatchScore: input.aiMatchScore,
        aiScreeningSummary: input.aiScreeningSummary,
        status: input.status,
        rejectedAtRound: isRejected ? 1 : null,
        currentRoundNumber: isAccepted ? 2 : application.currentRoundNumber,
        updatedAt: new Date(),
      })
      .where(eq(jobApplications.id, input.applicationId))
      .returning();

    // 3. Find and update Round 1 (Screening Round) if configured
    const [screeningRound] = await tx
      .select()
      .from(applicationInterviewRounds)
      .where(
        and(
          eq(applicationInterviewRounds.applicationId, input.applicationId),
          eq(applicationInterviewRounds.roundNumber, 1)
        )
      )
      .limit(1);

    let updatedRound = null;
    if (screeningRound) {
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
        .where(eq(applicationInterviewRounds.id, screeningRound.id))
        .returning();

      updatedRound = roundRes;
    }

    return {
      application: updatedApplication,
      screeningRound: updatedRound,
      matchedSkills: input.matchedSkills || [],
      missingSkills: input.missingSkills || [],
    };
  });
};

// ----------------------------------------------------
// APPLICATION INTERVIEW ROUNDS SERVICES
// ----------------------------------------------------

export const getApplicationInterviewRounds = async (applicationId: number) => {
  return await db
    .select({
      id: applicationInterviewRounds.id,
      applicationId: applicationInterviewRounds.applicationId,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      status: applicationInterviewRounds.status,
      result: applicationInterviewRounds.result,
      score: applicationInterviewRounds.score,
      scheduledAt: applicationInterviewRounds.scheduledAt,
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
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .where(eq(applicationInterviewRounds.applicationId, applicationId))
    .orderBy(applicationInterviewRounds.roundNumber);
};

export const getApplicationInterviewRoundById = async (roundId: number) => {
  const [round] = await db
    .select({
      id: applicationInterviewRounds.id,
      applicationId: applicationInterviewRounds.applicationId,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      status: applicationInterviewRounds.status,
      result: applicationInterviewRounds.result,
      score: applicationInterviewRounds.score,
      scheduledAt: applicationInterviewRounds.scheduledAt,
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
      application: {
        id: jobApplications.id,
        name: jobApplications.name,
        email: jobApplications.email,
        jobPostId: jobApplications.jobPostId,
        status: jobApplications.status,
      },
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .leftJoin(
      jobApplications,
      eq(applicationInterviewRounds.applicationId, jobApplications.id)
    )
    .where(eq(applicationInterviewRounds.id, roundId))
    .limit(1);

  return round || null;
};

export const createApplicationInterviewRound = async (
  input: CreateApplicationInterviewRoundInput
) => {
  return await db.transaction(async (tx) => {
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

    const [newRound] = await tx
      .insert(applicationInterviewRounds)
      .values({
        applicationId: input.applicationId,
        roundId: targetRoundId,
        roundNumber,
        status: input.status || 'pending',
        result: input.result || 'pending',
        score: input.score ?? null,
        scheduledAt: input.scheduledAt ?? null,
        completedAt: input.completedAt ?? null,
        feedback: input.feedback ?? null,
      })
      .returning();

    return newRound;
  });
};

export const updateApplicationInterviewRound = async (
  roundId: number,
  input: UpdateApplicationInterviewRoundInput
) => {
  return await db.transaction(async (tx) => {
    // 1. Fetch current round
    const [currentRound] = await tx
      .select()
      .from(applicationInterviewRounds)
      .where(eq(applicationInterviewRounds.id, roundId))
      .limit(1);

    if (!currentRound) {
      throw new Error(`Interview round with ID ${roundId} not found`);
    }

    const updateData: Partial<typeof applicationInterviewRounds.$inferInsert> = {
      updatedAt: new Date(),
    };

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

    // 3. Intelligent ATS workflow progression
    const newResult = input.result ?? currentRound.result;

    if (newResult === 'passed') {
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
    }

    return updatedRound;
  });
};

export const deleteApplicationInterviewRound = async (roundId: number) => {
  const [deleted] = await db
    .delete(applicationInterviewRounds)
    .where(eq(applicationInterviewRounds.id, roundId))
    .returning();

  return deleted;
};
