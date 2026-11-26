// Auth & User types
export interface User {
  id: number;
  email: string;
  name?: string;
  role?: string;
  avatarUrl?: string;
  createdAt: string;
}

export interface Profile {
  id: number;
  userId: number;
  name: string;
  phone?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuthResponse {
  token: string;
  user: User;
  organization?: Organization;
}

// Organization types
export interface Organization {
  id: number;
  name: string;
  companyName?: string;
  phone?: string;
  plan?: string;
  slug?: string;
  domain?: string;
  role?: 'owner' | 'admin' | 'member';
  createdAt: string;
  updatedAt?: string;
}

export interface OrgMember {
  id: number;
  userId: number;
  orgId: number;
  role: 'owner' | 'admin' | 'member';
  user?: User;
  createdAt: string;
  updatedAt?: string;
}

// Job Post types
export type JobStatus = 'draft' | 'published' | 'closed';
export type EmploymentType = 'Full Time' | 'Part Time' | 'Contract' | 'Temporary' | 'Internship' | 'Other';

export interface RoundInterviewer {
  id?: number;
  roundId?: number;
  interviewerEmail?: string;
  interviewerId?: number;
  name?: string;
  user?: {
    id: number;
    email: string;
    avatarUrl?: string | null;
  };
}

export interface JobInterviewRound {
  id?: number;
  jobPostId?: number;
  roundNumber: number;
  name: string;
  title: string; // e.g. "technical", "screening", "cultural"
  type?: string;
  description?: string;
  durationMinutes: number;
  interviewers?: RoundInterviewer[];
  interviewerIds?: number[];
}

export interface JobPost {
  id: number;
  orgId: number;
  userId?: number;
  title: string;
  description: string;
  skills?: string;
  minExperienceYears: number;
  noticePeriod?: string;
  salary?: string;
  location?: string;
  employmentType: EmploymentType;
  status: JobStatus;
  interviewRounds: number;
  hideSalary: boolean;
  applicationDeadline?: string;
  maxApplications?: number | null;
  applicationLimitResetAt?: string | null;
  applicationsCount?: number;
  totalApplicationsCount?: number;
  isApplicationLimitReached?: boolean;
  publishedAt?: string;
  closedAt?: string;
  createdAt: string;
  updatedAt: string;
  rounds?: JobInterviewRound[];
  interviewerIds?: number[];
  interviewers?: Interviewer[];
}

export interface PaginationInfo {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}

export interface PaginatedJobPosts {
  jobPosts: JobPost[];
  pagination: PaginationInfo;
}

// Candidate Application types
export type ApplicationStatus =
  | 'applied'
  | 'screening'
  | 'in_review'
  | 'interviewing'
  | 'offered'
  | 'hired'
  | 'rejected'
  | 'ai_rejected'
  | 'ai_in_progress'
  | 'manual_review_needed'
  | 'ai_accepted'
  | 'accepted';

export interface JobApplication {
  id: number;
  jobPostId: number;
  jobTitle?: string;
  jobPostTitle?: string;
  name: string;
  email: string;
  phone?: string;
  resumeUrl: string;
  currentCity?: string;
  currentSalary?: string;
  expectedSalary?: string;
  experienceYears?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  status: ApplicationStatus;
  currentRoundNumber: number;
  rejectedAtRound?: number;
  aiMatchScore?: number;
  aiScreeningSummary?: string;
  preferredSlots?: string[];
  finalDecisionNotes?: string;
  decidedBy?: string;
  decidedAt?: string;
  allRoundsPassed?: boolean;
  pendingFinalDecision?: boolean;
  isInterviewSchedulingPending?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationInterviewRound {
  id: number;
  applicationId: number;
  roundId: number;
  roundNumber: number;
  interviewerId?: number | null;
  status: 'pending' | 'scheduled' | 'in_progress' | 'completed' | 'cancelled';
  result: 'pending' | 'passed' | 'failed' | 'rejected' | 'skipped';
  score?: 'Poor' | 'Average' | 'Good' | 'Excellent' | null;
  scheduledAt?: string | null;
  meetingLink?: string | null;
  completedAt?: string | null;
  feedback?: string | null;
  createdAt: string;
  updatedAt: string;
  roundDetails?: {
    id: number;
    name: string;
    title: string;
    description?: string;
    durationMinutes: number;
  };
  interviewer?: {
    id: number;
    name: string;
    email: string;
    roles?: string[];
  } | null;
  application?: {
    id: number;
    name: string;
    email: string;
    orgId?: number;
  };
}

export interface CreateApplicationPayload {
  jobPostId: number;
  name: string;
  email: string;
  phone?: string;
  resumeUrl?: string;
  currentCity?: string;
  currentSalary?: string;
  expectedSalary?: string;
  experienceYears?: string;
  portfolioUrl?: string;
  linkedinUrl?: string;
  preferredSlots?: string[];
}

export interface GetApplicationsParams {
  jobPostId?: number;
  status?: ApplicationStatus | string;
  search?: string;
  minAiMatchScore?: number;
  pendingFinalDecision?: boolean;
  page?: number;
  limit?: number;
}

// Interviewer types
export interface InterviewerAvailabilitySlot {
  startTime: string;
  endTime: string;
  dayOfWeek?: number | string;
  date?: string;
}

export interface Interviewer {
  id: number;
  orgId: number;
  userId?: number;
  name: string;
  email: string;
  roles: string[];
  availability: InterviewerAvailabilitySlot[] | null;
  isActive: boolean;
  createdAt: string;
}

// Interview types
export type InterviewStatus = 'pending' | 'scheduled' | 'confirmed' | 'in_progress' | 'completed' | 'cancelled';
export type InterviewResult = 'pending' | 'passed' | 'failed' | 'rejected' | 'skipped';
export type InterviewScore = 'Poor' | 'Average' | 'Good' | 'Excellent';

export interface Interview {
  id: number;
  applicationId: number;
  candidateName?: string;
  candidateEmail?: string;
  candidate?: {
    id: number;
    name: string;
    email: string;
  };
  jobPostId: number;
  jobTitle?: string;
  interviewerId: number;
  interviewerName?: string;
  interviewer?: {
    id: number;
    name: string;
    email: string;
    roles?: string[];
  };
  roundNumber: number;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink?: string;
  calendarIcsUid?: string;
  calendarSyncStatus: 'synced' | 'failed' | 'pending' | 'none';
  status: InterviewStatus;
  result: InterviewResult;
  score?: InterviewScore;
  feedback?: string;
  completedAt?: string;
}

// Standard Backend Response
export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  error?: any;
}
