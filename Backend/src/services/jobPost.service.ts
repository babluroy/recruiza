import { eq, and, ilike, desc, count } from 'drizzle-orm';
import { db, jobPosts } from '../db_schemas';

export interface CreateJobPostInput {
  userId?: number | null;
  orgId?: number | null;
  title: string;
  description: string;
  skills?: string | null;
  noticePeriod?: string | null;
  salaryRange?: string | null;
  location?: string | null;
  employmentType?: string | null;
  status?: string | null;
  applicationDeadline?: Date | null;
  publishedAt?: Date | null;
  closedAt?: Date | null;
}

export interface UpdateJobPostInput {
  title?: string;
  description?: string;
  skills?: string | null;
  noticePeriod?: string | null;
  salaryRange?: string | null;
  location?: string | null;
  employmentType?: string | null;
  status?: string | null;
  applicationDeadline?: Date | null;
  publishedAt?: Date | null;
  closedAt?: Date | null;
  userId?: number | null;
  orgId?: number | null;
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
  const [newJobPost] = await db
    .insert(jobPosts)
    .values({
      userId: input.userId,
      orgId: input.orgId,
      title: input.title,
      description: input.description,
      skills: input.skills,
      noticePeriod: input.noticePeriod,
      salaryRange: input.salaryRange,
      location: input.location,
      employmentType: input.employmentType,
      status: input.status || 'draft',
      applicationDeadline: input.applicationDeadline,
      publishedAt: input.publishedAt,
      closedAt: input.closedAt,
    })
    .returning();
  return newJobPost;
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
    conditions.push(eq(jobPosts.status, filters.status));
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
  return jobPost || null;
};

export const updateJobPost = async (id: number, input: UpdateJobPostInput) => {
  const updateData: Record<string, any> = {
    updatedAt: new Date(),
  };

  if (input.title !== undefined) updateData.title = input.title;
  if (input.description !== undefined) updateData.description = input.description;
  if (input.skills !== undefined) updateData.skills = input.skills;
  if (input.noticePeriod !== undefined) updateData.noticePeriod = input.noticePeriod;
  if (input.salaryRange !== undefined) updateData.salaryRange = input.salaryRange;
  if (input.location !== undefined) updateData.location = input.location;
  if (input.employmentType !== undefined) updateData.employmentType = input.employmentType;
  if (input.status !== undefined) updateData.status = input.status;
  if (input.applicationDeadline !== undefined) updateData.applicationDeadline = input.applicationDeadline;
  if (input.publishedAt !== undefined) updateData.publishedAt = input.publishedAt;
  if (input.closedAt !== undefined) updateData.closedAt = input.closedAt;
  if (input.userId !== undefined) updateData.userId = input.userId;
  if (input.orgId !== undefined) updateData.orgId = input.orgId;

  const [updatedJobPost] = await db
    .update(jobPosts)
    .set(updateData)
    .where(eq(jobPosts.id, id))
    .returning();
  return updatedJobPost || null;
};

export const deleteJobPost = async (id: number) => {
  const [deletedJobPost] = await db
    .delete(jobPosts)
    .where(eq(jobPosts.id, id))
    .returning();
  return deletedJobPost || null;
};
