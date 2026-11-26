import { eq, and, ilike, desc, count, inArray, isNotNull, gte } from 'drizzle-orm';
import {
  db,
  jobPosts,
  jobInterviewRounds,
  jobRoundInterviewers,
  jobPostInterviewers,
  interviewers,
  interviews,
  applicationInterviewRounds,
  jobApplications,
  users,
  orgs,
} from '../db_schemas';
import { isAiScreeningRound } from './interviewScheduling.service';

export interface InterviewRoundInterviewerInput {
  interviewerId?: number;
  interviewerEmail?: string;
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
  maxApplications?: number | null;
  applicationLimitResetAt?: Date | null;
  publishedAt?: Date | null;
  closedAt?: Date | null;
  rounds?: InterviewRoundInput[];
  interviewerIds?: number[];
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
  maxApplications?: number | null;
  applicationLimitResetAt?: Date | null;
  publishedAt?: Date | null;
  closedAt?: Date | null;
  userId?: number | null;
  orgId?: number | null;
  rounds?: InterviewRoundInput[];
  interviewerIds?: number[];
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
  jobPosts: any[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
    hasNextPage: boolean;
    hasPrevPage: boolean;
  };
}

const validateAndFetchInterviewers = async (
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  interviewerIds: number[],
  orgId: number,
  allRoundsAreAiScreening: boolean = false
) => {
  const uniqueIds = Array.from(new Set(interviewerIds));
  if (uniqueIds.length === 0) {
    return [];
  }

  const found = await tx
    .select()
    .from(interviewers)
    .where(inArray(interviewers.id, uniqueIds));

  const foundMap = new Map(found.map((i) => [i.id, i]));
  const missingIds = uniqueIds.filter((id) => !foundMap.has(id));
  if (missingIds.length > 0) {
    throw new Error(`Invalid interviewer IDs (not found): ${missingIds.join(', ')}`);
  }

  const inactiveIds = found.filter((i) => !i.isActive).map((i) => i.id);
  if (inactiveIds.length > 0) {
    throw new Error(`Selected interviewers are inactive: ${inactiveIds.join(', ')}`);
  }

  const wrongOrgIds = found
    .filter((i) => i.orgId !== null && i.orgId !== orgId)
    .map((i) => i.id);
  if (wrongOrgIds.length > 0) {
    throw new Error(
      `Selected interviewers do not belong to organization ${orgId}: ${wrongOrgIds.join(', ')}`
    );
  }

  return uniqueIds.map((id) => foundMap.get(id)!);
};

const resolveRoundInterviewersAndPool = async (
  tx: Parameters<Parameters<typeof db.transaction>[0]>[0],
  orgId: number,
  rounds?: InterviewRoundInput[],
  topLevelInterviewerIds?: number[]
) => {
  const topIds = topLevelInterviewerIds ? [...topLevelInterviewerIds] : [];
  const roundIds: number[] = [];
  const roundEmails: string[] = [];

  if (rounds && rounds.length > 0) {
    for (const r of rounds) {
      if (r.interviewers && r.interviewers.length > 0) {
        for (const intr of r.interviewers) {
          if (intr.interviewerId) {
            roundIds.push(intr.interviewerId);
          }
          if (intr.interviewerEmail) {
            roundEmails.push(intr.interviewerEmail.trim().toLowerCase());
          }
        }
      }
    }
  }

  const allNeededIds = Array.from(new Set([...topIds, ...roundIds]));
  const allNeededEmails = Array.from(new Set(roundEmails));

  const fetchedInterviewers: Array<typeof interviewers.$inferSelect> = [];

  if (allNeededIds.length > 0) {
    const byId = await tx
      .select()
      .from(interviewers)
      .where(inArray(interviewers.id, allNeededIds));
    fetchedInterviewers.push(...byId);
  }

  if (allNeededEmails.length > 0) {
    const byEmail = await tx
      .select()
      .from(interviewers)
      .where(inArray(interviewers.email, allNeededEmails));
    for (const item of byEmail) {
      if (!fetchedInterviewers.some((f) => f.id === item.id)) {
        fetchedInterviewers.push(item);
      }
    }

    // Auto-create / link interviewers for any email not already registered in interviewers table
    const existingEmails = new Set(fetchedInterviewers.map((i) => i.email.trim().toLowerCase()));
    const missingEmails = allNeededEmails.filter((e) => !existingEmails.has(e.toLowerCase()));

    for (const missingEmail of missingEmails) {
      const normalizedEmail = missingEmail.trim().toLowerCase();
      const [existingUser] = await tx
        .select({ id: users.id, email: users.email })
        .from(users)
        .where(eq(users.email, normalizedEmail))
        .limit(1);

      const name = normalizedEmail.split('@')[0];
      const userId = existingUser?.id ?? null;

      const [newInterviewer] = await tx
        .insert(interviewers)
        .values({
          orgId,
          userId,
          name,
          email: normalizedEmail,
          roles: ['Technical Interviewer'],
          isActive: true,
        })
        .returning();

      fetchedInterviewers.push(newInterviewer);
    }
  }

  const idMap = new Map(fetchedInterviewers.map((i) => [i.id, i]));
  const emailMap = new Map(fetchedInterviewers.map((i) => [i.email.trim().toLowerCase(), i]));

  const normalizedRounds = (rounds || []).map((r) => {
    const resolvedInterviewers: Array<{ interviewerEmail: string; interviewerId?: number }> = [];

    if (r.interviewers && r.interviewers.length > 0) {
      for (const intr of r.interviewers) {
        let matchedEmail = intr.interviewerEmail?.trim().toLowerCase();
        let matchedId = intr.interviewerId;

        if (matchedId && !matchedEmail) {
          const found = idMap.get(matchedId);
          if (found) {
            matchedEmail = found.email.trim().toLowerCase();
          } else {
            throw new Error(`Interviewer ID ${matchedId} assigned to round ${r.roundNumber} was not found`);
          }
        } else if (matchedEmail && !matchedId) {
          const found = emailMap.get(matchedEmail);
          if (found) {
            matchedId = found.id;
          }
        }

        if (matchedEmail) {
          resolvedInterviewers.push({
            interviewerEmail: matchedEmail,
            interviewerId: matchedId,
          });
        }
      }
    }

    return {
      ...r,
      resolvedInterviewers,
    };
  });

  const resolvedPoolIds = Array.from(
    new Set([
      ...topIds,
      ...roundIds,
      ...normalizedRounds
        .flatMap((r) => r.resolvedInterviewers.map((i) => i.interviewerId))
        .filter((id): id is number => id !== undefined),
    ])
  );

  const allRoundsAreAiScreening =
    (rounds && rounds.length > 0)
      ? rounds.every((r) => isAiScreeningRound({ name: r.name, title: r.title, type: r.type }))
      : false;

  return { resolvedPoolIds, normalizedRounds, allRoundsAreAiScreening };
};

export const createJobPost = async (input: CreateJobPostInput) => {
  return await db.transaction(async (tx) => {
    const { resolvedPoolIds, normalizedRounds, allRoundsAreAiScreening } =
      await resolveRoundInterviewersAndPool(
        tx,
        input.orgId,
        input.rounds,
        input.interviewerIds
      );

    const validatedInterviewers = await validateAndFetchInterviewers(
      tx,
      resolvedPoolIds,
      input.orgId,
      allRoundsAreAiScreening
    );

    const roundsCount = normalizedRounds.length > 0
      ? normalizedRounds.length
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
        maxApplications: input.maxApplications ?? null,
        applicationLimitResetAt: input.applicationLimitResetAt ?? null,
        publishedAt: input.publishedAt,
        closedAt: input.closedAt,
      })
      .returning();

    if (validatedInterviewers.length > 0) {
      await tx.insert(jobPostInterviewers).values(
        validatedInterviewers.map((interviewer) => ({
          jobPostId: newJobPost.id,
          interviewerId: interviewer.id,
        }))
      );
    }

    const createdRounds: any[] = [];

    if (normalizedRounds.length > 0) {
      for (const round of normalizedRounds) {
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
        if (round.resolvedInterviewers && round.resolvedInterviewers.length > 0) {
          for (const interviewer of round.resolvedInterviewers) {
            const [newInterviewer] = await tx
              .insert(jobRoundInterviewers)
              .values({
                roundId: newRound.id,
                interviewerEmail: interviewer.interviewerEmail,
              })
              .returning();
            createdInterviewers.push({
              ...newInterviewer,
              interviewerId: interviewer.interviewerId,
            });
          }
        }

        createdRounds.push({
          ...newRound,
          type: round.type ?? newRound.title,
          interviewers: createdInterviewers,
        });
      }
    }

    return {
      ...newJobPost,
      interviewerIds: validatedInterviewers.map((i) => i.id),
      interviewers: validatedInterviewers,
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

  const jobPostIds = items.map((j) => j.id);
  const assignedByJob: Record<number, any[]> = {};

  if (jobPostIds.length > 0) {
    const assignedRows = await db
      .select({
        jobPostId: jobPostInterviewers.jobPostId,
        interviewer: {
          id: interviewers.id,
          name: interviewers.name,
          email: interviewers.email,
          roles: interviewers.roles,
          availability: interviewers.availability,
          isActive: interviewers.isActive,
        },
      })
      .from(jobPostInterviewers)
      .innerJoin(interviewers, eq(jobPostInterviewers.interviewerId, interviewers.id))
      .where(inArray(jobPostInterviewers.jobPostId, jobPostIds));

    for (const row of assignedRows) {
      if (!assignedByJob[row.jobPostId]) {
        assignedByJob[row.jobPostId] = [];
      }
      assignedByJob[row.jobPostId].push(row.interviewer);
    }
  }

  const applicationsByJob: Record<number, Array<{ createdAt: Date }>> = {};
  if (jobPostIds.length > 0) {
    const appRows = await db
      .select({
        jobPostId: jobApplications.jobPostId,
        createdAt: jobApplications.createdAt,
      })
      .from(jobApplications)
      .where(inArray(jobApplications.jobPostId, jobPostIds));

    for (const app of appRows) {
      if (!applicationsByJob[app.jobPostId]) {
        applicationsByJob[app.jobPostId] = [];
      }
      applicationsByJob[app.jobPostId].push(app);
    }
  }

  const enrichedItems = items.map((item) => {
    const apps = applicationsByJob[item.id] || [];
    const totalApplicationsCount = apps.length;
    const resetAtTime = item.applicationLimitResetAt ? new Date(item.applicationLimitResetAt).getTime() : null;
    const applicationsCount = resetAtTime
      ? apps.filter((a) => new Date(a.createdAt).getTime() >= resetAtTime).length
      : totalApplicationsCount;
    const isLimitSet = typeof item.maxApplications === 'number' && item.maxApplications > 0;
    const isApplicationLimitReached = isLimitSet ? applicationsCount >= item.maxApplications! : false;

    return {
      ...item,
      applicationsCount,
      totalApplicationsCount,
      isApplicationLimitReached,
      interviewerIds: (assignedByJob[item.id] || []).map((i) => i.id),
      interviewers: assignedByJob[item.id] || [],
    };
  });

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    jobPosts: enrichedItems,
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

export const getJobApplicationLimitInfo = async (
  jobPostId: number,
  maxApplications?: number | null,
  applicationLimitResetAt?: Date | null
) => {
  const [totalCountResult] = await db
    .select({ count: count() })
    .from(jobApplications)
    .where(eq(jobApplications.jobPostId, jobPostId));
  const totalApplicationsCount = totalCountResult?.count ?? 0;

  let applicationsCount = totalApplicationsCount;
  if (applicationLimitResetAt) {
    const [activeCountResult] = await db
      .select({ count: count() })
      .from(jobApplications)
      .where(
        and(
          eq(jobApplications.jobPostId, jobPostId),
          gte(jobApplications.createdAt, applicationLimitResetAt)
        )
      );
    applicationsCount = activeCountResult?.count ?? 0;
  }

  const isLimitSet = typeof maxApplications === 'number' && maxApplications > 0;
  const isApplicationLimitReached = isLimitSet ? applicationsCount >= maxApplications! : false;

  return {
    applicationsCount,
    totalApplicationsCount,
    isApplicationLimitReached,
  };
};

export const getJobPostById = async (id: number) => {
  const [jobPost] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, id))
    .limit(1);

  if (!jobPost) return null;

  const limitInfo = await getJobApplicationLimitInfo(
    id,
    jobPost.maxApplications,
    jobPost.applicationLimitResetAt
  );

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
        interviewerId: interviewers.id,
        name: interviewers.name,
        createdAt: jobRoundInterviewers.createdAt,
        user: {
          id: users.id,
          email: users.email,
          avatarUrl: users.avatarUrl,
        },
      })
      .from(jobRoundInterviewers)
      .leftJoin(interviewers, eq(jobRoundInterviewers.interviewerEmail, interviewers.email))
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

  const assignedInterviewers = await db
    .select({
      id: interviewers.id,
      name: interviewers.name,
      email: interviewers.email,
      roles: interviewers.roles,
      availability: interviewers.availability,
      isActive: interviewers.isActive,
    })
    .from(jobPostInterviewers)
    .innerJoin(interviewers, eq(jobPostInterviewers.interviewerId, interviewers.id))
    .where(eq(jobPostInterviewers.jobPostId, id));

  return {
    ...jobPost,
    ...limitInfo,
    interviewerIds: assignedInterviewers.map((i) => i.id),
    interviewers: assignedInterviewers,
    rounds: roundsWithInterviewers,
  };
};

export const getPublicJobPostById = async (id: number) => {
  const [jobPost] = await db
    .select({
      id: jobPosts.id,
      orgId: jobPosts.orgId,
      title: jobPosts.title,
      description: jobPosts.description,
      skills: jobPosts.skills,
      minExperienceYears: jobPosts.minExperienceYears,
      noticePeriod: jobPosts.noticePeriod,
      salary: jobPosts.salary,
      location: jobPosts.location,
      employmentType: jobPosts.employmentType,
      status: jobPosts.status,
      interviewRounds: jobPosts.interviewRounds,
      hideSalary: jobPosts.hideSalary,
      applicationDeadline: jobPosts.applicationDeadline,
      maxApplications: jobPosts.maxApplications,
      applicationLimitResetAt: jobPosts.applicationLimitResetAt,
      createdAt: jobPosts.createdAt,
    })
    .from(jobPosts)
    .where(eq(jobPosts.id, id))
    .limit(1);

  if (!jobPost) return null;

  const limitInfo = await getJobApplicationLimitInfo(
    id,
    jobPost.maxApplications,
    jobPost.applicationLimitResetAt
  );

  // Fetch organization info
  const [org] = await db
    .select({
      companyName: orgs.companyName,
    })
    .from(orgs)
    .where(eq(orgs.id, jobPost.orgId))
    .limit(1);

  // Fetch assigned active interviewers' availability for this job post
  const assignedInterviewers = await db
    .select({
      id: interviewers.id,
      availability: interviewers.availability,
    })
    .from(jobPostInterviewers)
    .innerJoin(interviewers, eq(jobPostInterviewers.interviewerId, interviewers.id))
    .where(and(eq(jobPostInterviewers.jobPostId, id), eq(interviewers.isActive, true)));

  const rawAvailability = assignedInterviewers
    .flatMap((i) => i.availability || [])
    .filter(Boolean);

  const interviewerIds = assignedInterviewers.map((i) => i.id);

  // Fetch active bookings for these interviewers to prevent double booking
  const bookedSlots: Array<{ start: string; end: string; interviewerId: number }> = [];

  if (interviewerIds.length > 0) {
    const activeInterviews = await db
      .select({
        interviewerId: interviews.interviewerId,
        scheduledAt: interviews.scheduledAt,
        durationMinutes: interviews.durationMinutes,
      })
      .from(interviews)
      .where(
        and(
          inArray(interviews.interviewerId, interviewerIds),
          inArray(interviews.status, ['scheduled', 'confirmed', 'in_progress'])
        )
      );

    const activeRounds = await db
      .select({
        interviewerId: applicationInterviewRounds.interviewerId,
        scheduledAt: applicationInterviewRounds.scheduledAt,
        durationMinutes: jobInterviewRounds.durationMinutes,
      })
      .from(applicationInterviewRounds)
      .leftJoin(
        jobInterviewRounds,
        eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
      )
      .where(
        and(
          inArray(applicationInterviewRounds.interviewerId, interviewerIds),
          inArray(applicationInterviewRounds.status, ['scheduled', 'in_progress']),
          isNotNull(applicationInterviewRounds.scheduledAt)
        )
      );

    for (const item of activeInterviews) {
      if (!item.scheduledAt) continue;
      const startMs = item.scheduledAt.getTime();
      const endMs = startMs + (item.durationMinutes || 60) * 60_000;
      bookedSlots.push({
        start: new Date(startMs).toISOString(),
        end: new Date(endMs).toISOString(),
        interviewerId: item.interviewerId,
      });
    }

    for (const item of activeRounds) {
      if (!item.scheduledAt || !item.interviewerId) continue;
      const startMs = item.scheduledAt.getTime();
      const endMs = startMs + (item.durationMinutes || 60) * 60_000;
      bookedSlots.push({
        start: new Date(startMs).toISOString(),
        end: new Date(endMs).toISOString(),
        interviewerId: item.interviewerId,
      });
    }
  }

  return {
    ...jobPost,
    ...limitInfo,
    companyName: org?.companyName || 'Hiring Organization',
    hideSalary: !!jobPost.hideSalary,
    hide_salary: !!jobPost.hideSalary,
    salary: jobPost.hideSalary ? null : jobPost.salary,
    salaryRange: jobPost.hideSalary ? null : jobPost.salary,
    assignedInterviewersCount: assignedInterviewers.length,
    assignedInterviewers: assignedInterviewers.map((i) => ({
      id: i.id,
      availability: i.availability || [],
    })),
    interviewerAvailability: rawAvailability,
    bookedSlots,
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
    if (input.maxApplications !== undefined) updateData.maxApplications = input.maxApplications;
    if (input.applicationLimitResetAt !== undefined) updateData.applicationLimitResetAt = input.applicationLimitResetAt;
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

    // Resolve round interviewers and interviewer pool if either is provided
    let normalizedRoundsToInsert: any[] | undefined = undefined;

    if (input.rounds !== undefined || input.interviewerIds !== undefined) {
      const { resolvedPoolIds, normalizedRounds, allRoundsAreAiScreening } =
        await resolveRoundInterviewersAndPool(
          tx,
          updatedJobPost.orgId,
          input.rounds,
          input.interviewerIds
        );

      const validatedInterviewers = await validateAndFetchInterviewers(
        tx,
        resolvedPoolIds,
        updatedJobPost.orgId,
        allRoundsAreAiScreening
      );

      await tx.delete(jobPostInterviewers).where(eq(jobPostInterviewers.jobPostId, id));
      if (validatedInterviewers.length > 0) {
        await tx.insert(jobPostInterviewers).values(
          validatedInterviewers.map((interviewer) => ({
            jobPostId: id,
            interviewerId: interviewer.id,
          }))
        );
      }

      if (input.rounds !== undefined) {
        normalizedRoundsToInsert = normalizedRounds;
      }
    }

    // Sync rounds and interviewers if provided
    if (normalizedRoundsToInsert !== undefined) {
      // Deleting rounds automatically cascades delete to jobRoundInterviewers
      await tx.delete(jobInterviewRounds).where(eq(jobInterviewRounds.jobPostId, id));

      for (const round of normalizedRoundsToInsert) {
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

        if (round.resolvedInterviewers && round.resolvedInterviewers.length > 0) {
          for (const interviewer of round.resolvedInterviewers) {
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
          interviewerId: interviewers.id,
          name: interviewers.name,
          createdAt: jobRoundInterviewers.createdAt,
          user: {
            id: users.id,
            email: users.email,
            avatarUrl: users.avatarUrl,
          },
        })
        .from(jobRoundInterviewers)
        .leftJoin(interviewers, eq(jobRoundInterviewers.interviewerEmail, interviewers.email))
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

    const assignedInterviewers = await tx
      .select({
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
        availability: interviewers.availability,
        isActive: interviewers.isActive,
      })
      .from(jobPostInterviewers)
      .innerJoin(interviewers, eq(jobPostInterviewers.interviewerId, interviewers.id))
      .where(eq(jobPostInterviewers.jobPostId, id));

    return {
      ...updatedJobPost,
      interviewerIds: assignedInterviewers.map((i) => i.id),
      interviewers: assignedInterviewers,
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

export const resetJobApplicationLimit = async (
  id: number,
  input: { maxApplications?: number | null; resetCounter?: boolean }
) => {
  const updateData: Record<string, any> = {
    updatedAt: new Date(),
  };

  if (input.resetCounter !== false) {
    updateData.applicationLimitResetAt = new Date();
  }

  if (input.maxApplications !== undefined) {
    updateData.maxApplications = input.maxApplications;
  }

  await db
    .update(jobPosts)
    .set(updateData)
    .where(eq(jobPosts.id, id));

  return await getJobPostById(id);
};

