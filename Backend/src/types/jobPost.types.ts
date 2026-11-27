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
