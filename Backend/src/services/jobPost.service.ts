import { eq, and, ilike, desc, count, inArray } from 'drizzle-orm';
import { db, jobPosts, jobInterviewRounds, jobRoundInterviewers, users } from '../db_schemas';

export interface InterviewRoundInterviewerInput {
  interviewerEmail: string;
}

export interface InterviewRoundInput {
  roundNumber: number;
  name: string;
  title?: string | null;
  type?: string | null;
  description?: string | null;
  durationMinutes?: number | null;
  interviewers?: InterviewRoundInterviewerInput[];
}

export interface CreateJobPostInput {
  userId?: number | null;
  orgId: number;
  title: string;
  description: string;
  skills?: string | null;
  minExperienceYears?: number | null;
  noticePeriod?: string | null;
  salary?: string | null;
  salaryRange?: string | null;
  location?: string | null;
  employmentType?: string | null;
  status?: string | null;
  interviewRounds?: number | null;
  hideSalary?: boolean | null;
  applicationDeadline?: Date | null;
  publishedAt?: Date | null;
  closedAt?: Date | null;
  rounds?: InterviewRoundInput[];
}

export interface UpdateJobPostInput {
  title?: string;
  description?: string;
  skills?: string | null;
  minExperienceYears?: number | null;
  noticePeriod?: string | null;
  salary?: string | null;
  salaryRange?: string | null;
  location?: string | null;
  employmentType?: string | null;
  status?: string | null;
  interviewRounds?: number | null;
  hideSalary?: boolean | null;
  applicationDeadline?: Date | null;
  publishedAt?: Date | null;
  closedAt?: Date | null;
  userId?: number | null;
  orgId?: number | null;
  rounds?: InterviewRoundInput[];
}

export interface GetJobPostsFilter {
  orgId?: number;
  userId?: number;
  status?: string;
  search?: string;
  page?: number;
  limit?: number;
}

export interface PaginatedJobPosts {
  jobPosts: (typeof jobPosts.$inferSelect)[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

export const createJobPost = async (input: CreateJobPostInput) => {
  return await db.transaction(async (tx) => {
    const roundsCount = input.rounds && input.rounds.length > 0
      ? input.rounds.length
      : (input.interviewRounds ?? 3);

    const [newJobPost] = await tx
      .insert(jobPosts)
      .values({
        userId: input.userId ?? null,
        orgId: input.orgId,
        title: input.title,
        description: input.description,
        skills: input.skills,
        minExperienceYears: input.minExperienceYears ?? 0,
        noticePeriod: input.noticePeriod,
        salary: input.salary ?? input.salaryRange ?? null,
        location: input.location,
        employmentType: (input.employmentType as any) || "Full Time",
        status: (input.status as any) || 'draft',
        interviewRounds: roundsCount,
        hideSalary: input.hideSalary ?? false,
        applicationDeadline: input.applicationDeadline,
        publishedAt: input.publishedAt,
        closedAt: input.closedAt,
      })
      .returning();

    const createdRounds: any[] = [];

    if (input.rounds && input.rounds.length > 0) {
      for (const round of input.rounds) {
        const [newRound] = await tx
          .insert(jobInterviewRounds)
          .values({
            jobPostId: newJobPost.id,
            roundNumber: round.roundNumber,
            name: round.name,
            title: round.title ?? round.type ?? 'technical',
            description: round.description ?? null,
            durationMinutes: round.durationMinutes ?? 45,
          })
          .returning();

        const createdInterviewers: any[] = [];
        if (round.interviewers && round.interviewers.length > 0) {
          for (const interviewer of round.interviewers) {
            const [newInterviewer] = await tx
              .insert(jobRoundInterviewers)
              .values({
                roundId: newRound.id,
                interviewerEmail: interviewer.interviewerEmail,
              })
              .returning();
            createdInterviewers.push(newInterviewer);
          }
        }

        createdRounds.push({
          ...newRound,
          interviewers: createdInterviewers,
        });
      }
    }

    return {
      ...newJobPost,
      rounds: createdRounds,
    };
  });
};

export const getAllJobPosts = async (filters: GetJobPostsFilter = {}): Promise<PaginatedJobPosts> => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 10));
  const offset = (page - 1) * limit;

  const conditions = [];

  if (filters.orgId !== undefined) {
    conditions.push(eq(jobPosts.orgId, filters.orgId));
  }
  if (filters.userId !== undefined) {
    conditions.push(eq(jobPosts.userId, filters.userId));
  }
  if (filters.status) {
    conditions.push(eq(jobPosts.status, filters.status as any));
  }
  if (filters.search) {
    conditions.push(ilike(jobPosts.title, `%${filters.search}%`));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  // Total count
  const countQuery = db.select({ total: count() }).from(jobPosts);
  const [{ total }] = whereClause ? await countQuery.where(whereClause) : await countQuery;

  // Paginated data query
  const dataQuery = db.select().from(jobPosts);
  const items = whereClause
    ? await dataQuery.where(whereClause).orderBy(desc(jobPosts.createdAt)).limit(limit).offset(offset)
    : await dataQuery.orderBy(desc(jobPosts.createdAt)).limit(limit).offset(offset);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    jobPosts: items,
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

export const getJobPostById = async (id: number) => {
  const [jobPost] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, id))
    .limit(1);

  if (!jobPost) return null;

  // Fetch all rounds for this job post
  const rounds = await db
    .select()
    .from(jobInterviewRounds)
    .where(eq(jobInterviewRounds.jobPostId, id))
    .orderBy(jobInterviewRounds.roundNumber);

  const roundIds = rounds.map((r) => r.id);
  const interviewersByRound: Record<number, any[]> = {};

  if (roundIds.length > 0) {
    const interviewersList = await db
      .select({
        id: jobRoundInterviewers.id,
        roundId: jobRoundInterviewers.roundId,
        interviewerEmail: jobRoundInterviewers.interviewerEmail,
        createdAt: jobRoundInterviewers.createdAt,
        user: {
          id: users.id,
          email: users.email,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(jobRoundInterviewers)
      .leftJoin(users, eq(jobRoundInterviewers.interviewerEmail, users.email))
      .where(inArray(jobRoundInterviewers.roundId, roundIds));

    for (const item of interviewersList) {
      if (!interviewersByRound[item.roundId]) {
        interviewersByRound[item.roundId] = [];
      }
      interviewersByRound[item.roundId].push(item);
    }
  }

  const roundsWithInterviewers = rounds.map((round) => ({
    ...round,
    interviewers: interviewersByRound[round.id] || [],
  }));

  return {
    ...jobPost,
    rounds: roundsWithInterviewers,
  };
};

export const updateJobPost = async (id: number, input: UpdateJobPostInput) => {
  return await db.transaction(async (tx) => {
    const updateData: Record<string, any> = {
      updatedAt: new Date(),
    };

    if (input.title !== undefined) updateData.title = input.title;
    if (input.description !== undefined) updateData.description = input.description;
    if (input.skills !== undefined) updateData.skills = input.skills;
    if (input.minExperienceYears !== undefined) updateData.minExperienceYears = input.minExperienceYears;
    if (input.noticePeriod !== undefined) updateData.noticePeriod = input.noticePeriod;
    if (input.salary !== undefined) updateData.salary = input.salary;
    else if (input.salaryRange !== undefined) updateData.salary = input.salaryRange;
    if (input.location !== undefined) updateData.location = input.location;
    if (input.employmentType !== undefined) updateData.employmentType = input.employmentType;
    if (input.status !== undefined) updateData.status = input.status;
    if (input.hideSalary !== undefined) updateData.hideSalary = input.hideSalary;
    if (input.applicationDeadline !== undefined) updateData.applicationDeadline = input.applicationDeadline;
    if (input.publishedAt !== undefined) updateData.publishedAt = input.publishedAt;
    if (input.closedAt !== undefined) updateData.closedAt = input.closedAt;
    if (input.userId !== undefined) updateData.userId = input.userId;
    if (input.orgId !== undefined) updateData.orgId = input.orgId;

    if (input.rounds !== undefined) {
      updateData.interviewRounds = input.rounds.length;
    } else if (input.interviewRounds !== undefined) {
      updateData.interviewRounds = input.interviewRounds;
    }

    const [updatedJobPost] = await tx
      .update(jobPosts)
      .set(updateData)
      .where(eq(jobPosts.id, id))
      .returning();

    if (!updatedJobPost) return null;

    // Sync rounds and interviewers if provided
    if (input.rounds !== undefined) {
      // Deleting rounds automatically cascades delete to jobRoundInterviewers
      await tx.delete(jobInterviewRounds).where(eq(jobInterviewRounds.jobPostId, id));

      for (const round of input.rounds) {
        const [newRound] = await tx
          .insert(jobInterviewRounds)
          .values({
            jobPostId: id,
            roundNumber: round.roundNumber,
            name: round.name,
            title: round.title ?? round.type ?? 'technical',
            description: round.description ?? null,
            durationMinutes: round.durationMinutes ?? 45,
          })
          .returning();

        if (round.interviewers && round.interviewers.length > 0) {
          for (const interviewer of round.interviewers) {
            await tx
              .insert(jobRoundInterviewers)
              .values({
                roundId: newRound.id,
                interviewerEmail: interviewer.interviewerEmail,
              });
          }
        }
      }
    }

    // Fetch all updated rounds for this job post
    const rounds = await tx
      .select()
      .from(jobInterviewRounds)
      .where(eq(jobInterviewRounds.jobPostId, id))
      .orderBy(jobInterviewRounds.roundNumber);

    const roundIds = rounds.map((r) => r.id);
    const interviewersByRound: Record<number, any[]> = {};

    if (roundIds.length > 0) {
      const interviewersList = await tx
        .select({
          id: jobRoundInterviewers.id,
          roundId: jobRoundInterviewers.roundId,
          interviewerEmail: jobRoundInterviewers.interviewerEmail,
          createdAt: jobRoundInterviewers.createdAt,
          user: {
            id: users.id,
            email: users.email,
            avatarUrl: users.avatarUrl,
          },
        })
        .from(jobRoundInterviewers)
        .leftJoin(users, eq(jobRoundInterviewers.interviewerEmail, users.email))
        .where(inArray(jobRoundInterviewers.roundId, roundIds));

      for (const item of interviewersList) {
        if (!interviewersByRound[item.roundId]) {
          interviewersByRound[item.roundId] = [];
        }
        interviewersByRound[item.roundId].push(item);
      }
    }

    const roundsWithInterviewers = rounds.map((round) => ({
      ...round,
      interviewers: interviewersByRound[round.id] || [],
    }));

    return {
      ...updatedJobPost,
      rounds: roundsWithInterviewers,
    };
  });
};

export const deleteJobPost = async (id: number) => {
  const [deletedJobPost] = await db
    .delete(jobPosts)
    .where(eq(jobPosts.id, id))
    .returning();
  return deletedJobPost || null;
};

