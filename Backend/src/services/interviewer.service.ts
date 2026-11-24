import { eq, and, desc, count, sql } from 'drizzle-orm';
import {
  db,
  interviewers,
  interviews,
  jobPosts,
  jobApplications,
  users,
  InterviewerAvailabilitySlot,
} from '../db_schemas';
import { addOrgMember } from './orgMember.service';

export interface CreateInterviewerInput {
  orgId?: number | null;
  name: string;
  email: string;
  roles: string[];
  availability?: InterviewerAvailabilitySlot[] | null;
  isActive?: boolean;
}

export interface UpdateInterviewerInput {
  name?: string;
  email?: string;
  roles?: string[];
  availability?: InterviewerAvailabilitySlot[] | null;
  isActive?: boolean;
}

export interface GetInterviewersFilter {
  orgId?: number;
  role?: string;
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export const createInterviewer = async (input: CreateInterviewerInput) => {
  const normalizedEmail = input.email.trim().toLowerCase();
  const normalizedRoles = Array.from(
    new Set(input.roles.map((r) => r.trim()).filter(Boolean))
  );

  // 1. Verify that the user already has an account
  const [existingUser] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!existingUser) {
    throw new Error(
      `User with email "${normalizedEmail}" does not have an account. The interviewer must create an account first before being added.`
    );
  }

  // 2. Check if interviewer profile already exists
  const [existing] = await db
    .select({ id: interviewers.id })
    .from(interviewers)
    .where(eq(interviewers.email, normalizedEmail))
    .limit(1);

  if (existing) {
    throw new Error(`Interviewer with email "${normalizedEmail}" already exists`);
  }

  // 3. Ensure the user is added to the organization as a member
  if (input.orgId) {
    await addOrgMember({
      userId: existingUser.id,
      orgId: input.orgId,
      role: 'member',
    });
  }

  const [created] = await db
    .insert(interviewers)
    .values({
      orgId: input.orgId ?? null,
      userId: existingUser.id,
      name: input.name.trim(),
      email: normalizedEmail,
      roles: normalizedRoles,
      availability: input.availability === undefined ? null : input.availability,
      isActive: input.isActive ?? true,
    })
    .returning();

  return created;
};

export const getAllInterviewers = async (filters: GetInterviewersFilter = {}) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const offset = (page - 1) * limit;

  const conditions = [];

  if (filters.orgId !== undefined) {
    conditions.push(eq(interviewers.orgId, filters.orgId));
  }
  if (filters.isActive !== undefined) {
    conditions.push(eq(interviewers.isActive, filters.isActive));
  }
  if (filters.search) {
    const pattern = `%${filters.search}%`;
    conditions.push(
      sql`(${interviewers.name} ILIKE ${pattern} OR ${interviewers.email} ILIKE ${pattern})`
    );
  }
  if (filters.role) {
    const rolePattern = `%${filters.role}%`;
    conditions.push(sql`${interviewers.roles}::text ILIKE ${rolePattern}`);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countQuery = db.select({ total: count() }).from(interviewers);
  const [{ total }] = whereClause ? await countQuery.where(whereClause) : await countQuery;

  const dataQuery = db.select().from(interviewers);
  const items = whereClause
    ? await dataQuery.where(whereClause).orderBy(desc(interviewers.createdAt)).limit(limit).offset(offset)
    : await dataQuery.orderBy(desc(interviewers.createdAt)).limit(limit).offset(offset);

  const totalPages = Math.ceil(total / limit) || 1;

  return {
    interviewers: items,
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

export const getInterviewerById = async (id: number) => {
  const [interviewer] = await db
    .select()
    .from(interviewers)
    .where(eq(interviewers.id, id))
    .limit(1);

  if (!interviewer) return null;

  const scheduledInterviews = await db
    .select({
      id: interviews.id,
      applicationId: interviews.applicationId,
      jobPostId: interviews.jobPostId,
      jobTitle: jobPosts.title,
      candidateName: jobApplications.name,
      candidateEmail: jobApplications.email,
      roundNumber: interviews.roundNumber,
      scheduledAt: interviews.scheduledAt,
      durationMinutes: interviews.durationMinutes,
      status: interviews.status,
      createdAt: interviews.createdAt,
    })
    .from(interviews)
    .leftJoin(jobPosts, eq(interviews.jobPostId, jobPosts.id))
    .leftJoin(jobApplications, eq(interviews.applicationId, jobApplications.id))
    .where(eq(interviews.interviewerId, id))
    .orderBy(interviews.scheduledAt);

  return {
    ...interviewer,
    scheduledInterviews,
  };
};

export const updateInterviewer = async (id: number, input: UpdateInterviewerInput) => {
  const [existing] = await db
    .select()
    .from(interviewers)
    .where(eq(interviewers.id, id))
    .limit(1);

  if (!existing) return null;

  const updateData: Partial<typeof interviewers.$inferInsert> = {
    updatedAt: new Date(),
  };

  if (input.name !== undefined) updateData.name = input.name.trim();
  if (input.email !== undefined) {
    const normalizedEmail = input.email.trim().toLowerCase();
    if (normalizedEmail !== existing.email) {
      const [duplicate] = await db
        .select({ id: interviewers.id })
        .from(interviewers)
        .where(eq(interviewers.email, normalizedEmail))
        .limit(1);
      if (duplicate) {
        throw new Error(`Interviewer with email "${normalizedEmail}" already exists`);
      }
    }
    updateData.email = normalizedEmail;
  }
  if (input.roles !== undefined) {
    updateData.roles = Array.from(new Set(input.roles.map((r) => r.trim()).filter(Boolean)));
  }
  if (input.availability !== undefined) {
    updateData.availability = input.availability;
  }
  if (input.isActive !== undefined) {
    updateData.isActive = input.isActive;
  }

  const [updated] = await db
    .update(interviewers)
    .set(updateData)
    .where(eq(interviewers.id, id))
    .returning();

  return updated || null;
};

export const updateInterviewerAvailability = async (
  id: number,
  availability: InterviewerAvailabilitySlot[] | null
) => {
  return updateInterviewer(id, { availability });
};

export const deleteInterviewer = async (id: number) => {
  const [deleted] = await db
    .delete(interviewers)
    .where(eq(interviewers.id, id))
    .returning();

  return deleted || null;
};

