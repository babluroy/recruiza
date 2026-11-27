import {
  ApplicationStatus,
  RoundStatus,
  RoundResult,
  RoundScore,
} from '../constants';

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

export type FinalCandidateDecision = 'selected' | 'offered' | 'hired' | 'rejected';

export interface FinalizeCandidateDecisionInput {
  applicationId: number;
  decision: FinalCandidateDecision;
  notes?: string | null;
  decidedByUserId: number;
  decidedByEmail: string;
}
