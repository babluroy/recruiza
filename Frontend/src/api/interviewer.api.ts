import { api } from '../lib/axios';
import { ApiResponse, Interviewer, InterviewerAvailabilitySlot } from '../types';

export const interviewerApi = {
  getAll: async () => {
    return api.get<any, ApiResponse<Interviewer[]>>('/interviewers');
  },

  getById: async (id: number) => {
    return api.get<any, ApiResponse<Interviewer>>(`/interviewers/${id}`);
  },

  create: async (data: {
    name: string;
    email: string;
    roles: string[];
    preferredCalendar?: string;
  }) => {
    return api.post<any, ApiResponse<Interviewer>>('/interviewers', data);
  },

  update: async (id: number, data: Partial<Interviewer>) => {
    return api.put<any, ApiResponse<Interviewer>>(`/interviewers/${id}`, data);
  },

  updateAvailability: async (id: number, availability: InterviewerAvailabilitySlot[]) => {
    return api.put<any, ApiResponse<Interviewer>>(`/interviewers/${id}/availability`, { availability });
  },

  delete: async (id: number) => {
    return api.delete<any, ApiResponse<{ message: string }>>(`/interviewers/${id}`);
  },
};
