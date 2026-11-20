import { api } from '../lib/axios';
import { ApiResponse, Interview, InterviewScore, InterviewResult } from '../types';

export const interviewApi = {
  getAll: async (params?: { applicationId?: number; status?: string }) => {
    return api.get<any, ApiResponse<Interview[]>>('/interviews', { params });
  },

  getById: async (id: number) => {
    return api.get<any, ApiResponse<Interview>>(`/interviews/${id}`);
  },

  syncCalendar: async (interviewId: number) => {
    return api.post<any, ApiResponse<{ message: string; interview: Interview }>>(
      `/interviews/${interviewId}/sync-calendar`
    );
  },

  getCalendarLinks: async (interviewId: number) => {
    return api.get<
      any,
      ApiResponse<{
        googleCalendarLink?: string;
        outlookCalendarLink?: string;
        icsDownloadUrl?: string;
      }>
    >(`/interviews/${interviewId}/calendar-links`);
  },

  submitFeedback: async (
    interviewId: number,
    payload: { score: InterviewScore; result: InterviewResult; feedback: string }
  ) => {
    return api.post<any, ApiResponse<Interview>>(`/interviews/${interviewId}/feedback`, payload);
  },

  cancelCalendar: async (interviewId: number) => {
    return api.delete<any, ApiResponse<{ message: string }>>(`/interviews/${interviewId}/calendar`);
  },
};
