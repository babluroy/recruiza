import { api } from '../lib/axios';
import { ApiResponse, JobPost, PaginatedJobPosts } from '../types';

export interface GetJobPostsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  userId?: number;
}

export const jobPostApi = {
  getAll: async (params?: GetJobPostsParams) => {
    return api.get<any, ApiResponse<PaginatedJobPosts>>('/job-posts', { params });
  },

  getById: async (id: number) => {
    return api.get<any, ApiResponse<JobPost>>(`/job-posts/${id}`);
  },

  getPublicById: async (id: number) => {
    return api.get<any, ApiResponse<JobPost & { companyName?: string }>>(`/job-posts/public/${id}`);
  },

  create: async (data: Partial<JobPost>) => {
    return api.post<any, ApiResponse<JobPost>>('/job-posts', data);
  },

  update: async (id: number, data: Partial<JobPost>) => {
    return api.put<any, ApiResponse<JobPost>>(`/job-posts/${id}`, data);
  },

  updateStatus: async (id: number, status: 'draft' | 'published' | 'closed') => {
    return api.patch<any, ApiResponse<JobPost>>(`/job-posts/${id}`, { status });
  },

  delete: async (id: number) => {
    return api.delete<any, ApiResponse<{ message: string }>>(`/job-posts/${id}`);
  },

  resetApplicationLimit: async (id: number, data?: { maxApplications?: number | null; resetCounter?: boolean }) => {
    return api.post<any, ApiResponse<JobPost>>(`/job-posts/${id}/reset-application-limit`, data ?? {});
  },
};
