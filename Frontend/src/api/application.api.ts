import { api } from '../lib/axios';
import {
  ApiResponse,
  JobApplication,
  ApplicationStatus,
  ApplicationInterviewRound,
  CreateApplicationPayload,
  GetApplicationsParams,
  InterviewStatus,
  InterviewResult,
  InterviewScore,
  PaginationInfo,
} from '../types';

export const applicationApi = {
  // Get all job applications with comprehensive filters & pagination
  getAll: async (params?: GetApplicationsParams) => {
    return api.get<any, ApiResponse<{ applications: JobApplication[]; pagination?: PaginationInfo } | JobApplication[]>>(
      '/job-applications',
      { params }
    );
  },

  // Get applications that have passed all interview rounds and are pending final decision
  getPendingDecisions: async (params?: { jobPostId?: number; search?: string; page?: number; limit?: number }) => {
    return api.get<any, ApiResponse<{ applications: JobApplication[]; pagination?: PaginationInfo } | JobApplication[]>>(
      '/job-applications/pending-decision',
      { params }
    );
  },

  // Get a single job application by ID
  getById: async (id: number) => {
    return api.get<any, ApiResponse<JobApplication>>(`/job-applications/${id}`);
  },

  // Create / submit a new candidate job application (supports multipart/form-data or json)
  create: async (data: FormData | CreateApplicationPayload) => {
    if (data instanceof FormData) {
      return api.post<any, ApiResponse<JobApplication>>('/job-applications', data, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
    }
    return api.post<any, ApiResponse<JobApplication>>('/job-applications', data);
  },

  // Public candidate application helper
  submitPublicApplication: async (formData: FormData) => {
    return api.post<any, ApiResponse<JobApplication>>('/job-applications', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Upload resume file only and retrieve Supabase storage URL
  uploadResumeOnly: async (formData: FormData) => {
    return api.post<any, ApiResponse<{ resumeUrl: string }>>('/job-applications/upload-resume', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  // Update candidate profile and application details
  update: async (id: number, data: Partial<JobApplication>) => {
    return api.patch<any, ApiResponse<JobApplication>>(`/job-applications/${id}`, data);
  },

  // Update application status and optional round metadata
  updateStatus: async (
    id: number,
    payload:
      | {
          status: ApplicationStatus;
          rejectedAtRound?: number;
          currentRoundNumber?: number;
        }
      | ApplicationStatus
  ) => {
    const body = typeof payload === 'string' ? { status: payload } : payload;
    return api.patch<any, ApiResponse<JobApplication>>(`/job-applications/${id}/status`, body);
  },

  // Finalize candidate offer or rejection decision
  finalizeDecision: async (
    id: number,
    payload: {
      decision: 'selected' | 'offered' | 'hired' | 'rejected';
      notes?: string;
    }
  ) => {
    return api.post<
      any,
      ApiResponse<{ application: JobApplication; jobTitle: string; targetStatus: string }>
    >(`/job-applications/${id}/decision`, payload);
  },

  // Delete candidate job application
  delete: async (id: number) => {
    return api.delete<any, ApiResponse<{ message?: string }>>(`/job-applications/${id}`);
  },

  // ==========================================
  // Application Interview Rounds Endpoints
  // ==========================================

  // Get all interview rounds for a specific candidate application
  getRounds: async (applicationId: number) => {
    return api.get<any, ApiResponse<ApplicationInterviewRound[]>>(
      `/job-applications/${applicationId}/rounds`
    );
  },

  // Get specific application interview round by ID
  getRoundById: async (applicationId: number, roundId: number) => {
    return api.get<any, ApiResponse<ApplicationInterviewRound>>(
      `/job-applications/${applicationId}/rounds/${roundId}`
    );
  },

  // Create a new interview round for an application
  createRound: async (
    applicationId: number,
    payload: {
      roundId?: number;
      roundNumber?: number;
      name?: string;
      interviewerId?: number | null;
      status?: InterviewStatus;
      result?: InterviewResult;
      score?: InterviewScore | null;
      scheduledAt?: string | null;
      completedAt?: string | null;
      feedback?: string | null;
    }
  ) => {
    return api.post<any, ApiResponse<ApplicationInterviewRound>>(
      `/job-applications/${applicationId}/rounds`,
      payload
    );
  },

  // Update an existing interview round (score, result, feedback, status, interviewer, date)
  updateRound: async (
    applicationId: number,
    roundId: number,
    payload: {
      interviewerId?: number | null;
      status?: InterviewStatus;
      result?: InterviewResult;
      score?: InterviewScore | null;
      scheduledAt?: string | null;
      completedAt?: string | null;
      feedback?: string | null;
    }
  ) => {
    return api.patch<any, ApiResponse<ApplicationInterviewRound>>(
      `/job-applications/${applicationId}/rounds/${roundId}`,
      payload
    );
  },

  // Delete an interview round from an application
  deleteRound: async (applicationId: number, roundId: number) => {
    return api.delete<any, ApiResponse<{ message?: string }>>(
      `/job-applications/${applicationId}/rounds/${roundId}`
    );
  },

  // Direct /application-interview-rounds endpoints (standalone round access without applicationId)
  getRoundDirect: async (roundId: number) => {
    return api.get<any, ApiResponse<ApplicationInterviewRound>>(
      `/application-interview-rounds/${roundId}`
    );
  },

  updateRoundDirect: async (
    roundId: number,
    payload: {
      interviewerId?: number | null;
      status?: InterviewStatus;
      result?: InterviewResult;
      score?: InterviewScore | null;
      scheduledAt?: string | null;
      completedAt?: string | null;
      feedback?: string | null;
    }
  ) => {
    return api.patch<any, ApiResponse<ApplicationInterviewRound>>(
      `/application-interview-rounds/${roundId}`,
      payload
    );
  },

  deleteRoundDirect: async (roundId: number) => {
    return api.delete<any, ApiResponse<{ message?: string }>>(
      `/application-interview-rounds/${roundId}`
    );
  },
};
