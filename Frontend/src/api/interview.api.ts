import { api } from '../lib/axios';
import {
  ApiResponse,
  Interview,
  InterviewScore,
  InterviewResult,
  PaginationInfo,
} from '../types';

export interface GetInterviewsParams {
  jobPostId?: number;
  applicationId?: number;
  interviewerId?: number;
  status?: string;
  result?: string;
  page?: number;
  limit?: number;
}

export interface InterviewCalendarLinks {
  interviewId: number;
  scheduledAt: string;
  durationMinutes: number;
  meetingLink: string;
  calendarSyncStatus: string;
  webLinks: {
    googleAddUrl: string;
    outlookAddUrl: string;
    office365AddUrl: string;
  };
  icsDownloadUrl: string;
}

export interface SubmitFeedbackPayload {
  score?: InterviewScore | null;
  result: InterviewResult;
  feedback: string;
  completedAt?: string | null;
  token?: string;
}

export interface InterviewDetail extends Interview {
  feedbackToken?: string | null;
  feedbackUrl?: string | null;
}

export const interviewApi = {
  // Get all scheduled interviews with filters & pagination
  getAll: async (params?: GetInterviewsParams) => {
    return api.get<
      any,
      ApiResponse<{ interviews: Interview[]; pagination?: PaginationInfo } | Interview[]>
    >('/interviews', { params });
  },

  // Get specific interview with feedback token & URLs
  getById: async (id: number) => {
    return api.get<any, ApiResponse<InterviewDetail>>(`/interviews/${id}`);
  },

  // Synchronize interview to interviewer's connected calendar (Google / Outlook)
  syncCalendar: async (interviewId: number) => {
    return api.post<any, ApiResponse<{ message: string; interview: Interview }>>(
      `/interviews/${interviewId}/sync-calendar`
    );
  },

  // Get 1-click web calendar add links (Google, Outlook, Office365, ICS)
  getCalendarLinks: async (interviewId: number) => {
    return api.get<any, ApiResponse<InterviewCalendarLinks>>(
      `/interviews/${interviewId}/calendar-links`
    );
  },

  // Submit scorecard feedback and evaluation results
  submitFeedback: async (
    interviewId: number,
    payload: SubmitFeedbackPayload,
    token?: string
  ) => {
    return api.post<any, ApiResponse<Interview>>(
      `/interviews/${interviewId}/feedback`,
      payload,
      token ? { headers: { 'X-Feedback-Token': token } } : undefined
    );
  },

  // Partially update scorecard evaluation
  patchFeedback: async (
    interviewId: number,
    payload: SubmitFeedbackPayload
  ) => {
    return api.patch<any, ApiResponse<Interview>>(
      `/interviews/${interviewId}/feedback`,
      payload
    );
  },

  // Cancel scheduled interview (Admins and HR only)
  cancelInterview: async (interviewId: number, reason?: string) => {
    return api.post<any, ApiResponse<{ message: string; interview: Interview }>>(
      `/interviews/${interviewId}/cancel`,
      { reason }
    );
  },

  // Cancel synchronized calendar events
  cancelCalendar: async (interviewId: number) => {
    return api.delete<any, ApiResponse<{ message: string }>>(
      `/interviews/${interviewId}/calendar`
    );
  },

  // Direct ICS download URL builder
  getIcsExportUrl: (interviewId: number) => {
    const base = import.meta.env.VITE_API_URL || '/api';
    return `${base}/interviews/${interviewId}/export.ics`;
  },
};
