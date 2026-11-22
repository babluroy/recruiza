import { api } from '../lib/axios';
import {
  ApiResponse,
  ApplicationInterviewRound,
  InterviewStatus,
  InterviewResult,
  InterviewScore,
} from '../types';

export interface UpdateInterviewRoundPayload {
  interviewerId?: number | null;
  status?: InterviewStatus;
  result?: InterviewResult;
  score?: InterviewScore | null;
  scheduledAt?: string | null;
  completedAt?: string | null;
  feedback?: string | null;
}

export const applicationInterviewRoundApi = {
  // Get interview round details by ID
  getById: async (id: number) => {
    return api.get<any, ApiResponse<ApplicationInterviewRound>>(
      `/application-interview-rounds/${id}`
    );
  },

  // Full update for an interview round (PUT)
  update: async (id: number, payload: UpdateInterviewRoundPayload) => {
    return api.put<any, ApiResponse<ApplicationInterviewRound>>(
      `/application-interview-rounds/${id}`,
      payload
    );
  },

  // Partial update for an interview round (PATCH)
  patch: async (id: number, payload: UpdateInterviewRoundPayload) => {
    return api.patch<any, ApiResponse<ApplicationInterviewRound>>(
      `/application-interview-rounds/${id}`,
      payload
    );
  },

  // Delete an interview round by ID
  delete: async (id: number) => {
    return api.delete<any, ApiResponse<{ message?: string }>>(
      `/application-interview-rounds/${id}`
    );
  },
};
