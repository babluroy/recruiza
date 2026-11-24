import { api } from '../lib/axios';
import {
  ApiResponse,
  Interviewer,
  InterviewerAvailabilitySlot,
  PaginationInfo,
} from '../types';

export interface GetInterviewersParams {
  search?: string;
  role?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}

export const interviewerApi = {
  getAll: async (params?: GetInterviewersParams) => {
    return api.get<
      any,
      ApiResponse<{ interviewers: Interviewer[]; pagination?: PaginationInfo } | Interviewer[]>
    >('/interviewers', { params });
  },

  getMe: async () => {
    return api.get<any, ApiResponse<Interviewer | null>>('/interviewers/me');
  },

  getById: async (id: number) => {
    return api.get<any, ApiResponse<Interviewer>>(`/interviewers/${id}`);
  },

  create: async (data: {
    name: string;
    email: string;
    roles: string[];
    isActive?: boolean;
    availability?: InterviewerAvailabilitySlot[] | null;
  }) => {
    return api.post<any, ApiResponse<Interviewer>>('/interviewers', data);
  },

  update: async (id: number, data: Partial<Interviewer>) => {
    return api.put<any, ApiResponse<Interviewer>>(`/interviewers/${id}`, data);
  },

  patch: async (id: number, data: Partial<Interviewer>) => {
    return api.patch<any, ApiResponse<Interviewer>>(`/interviewers/${id}`, data);
  },

  updateAvailability: async (id: number, availability: InterviewerAvailabilitySlot[]) => {
    return api.put<any, ApiResponse<Interviewer>>(`/interviewers/${id}/availability`, {
      availability,
    });
  },

  delete: async (id: number) => {
    return api.delete<any, ApiResponse<{ message: string }>>(`/interviewers/${id}`);
  },
};
