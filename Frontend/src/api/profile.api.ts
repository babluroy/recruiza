import { api } from '../lib/axios';
import { ApiResponse, Profile } from '../types';

export interface UpsertProfilePayload {
  name: string;
  phone?: string;
}

export const profileApi = {
  // Get current authenticated user's profile
  getMyProfile: async () => {
    return api.get<any, ApiResponse<Profile>>('/profiles/me');
  },

  // Create or update current user's profile
  upsertMyProfile: async (payload: UpsertProfilePayload) => {
    return api.put<any, ApiResponse<Profile>>('/profiles/me', payload);
  },

  // Get all profiles
  getAll: async () => {
    return api.get<any, ApiResponse<Profile[]>>('/profiles');
  },

  // Get profile by ID
  getById: async (id: number) => {
    return api.get<any, ApiResponse<Profile>>(`/profiles/${id}`);
  },

  // Update profile by ID
  update: async (id: number, payload: Partial<UpsertProfilePayload>) => {
    return api.put<any, ApiResponse<Profile>>(`/profiles/${id}`, payload);
  },

  // Delete profile by ID
  delete: async (id: number) => {
    return api.delete<any, ApiResponse<{ message?: string }>>(`/profiles/${id}`);
  },
};
