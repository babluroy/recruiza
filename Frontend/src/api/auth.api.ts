import { api } from '../lib/axios';
import { ApiResponse, User, Organization } from '../types';

export const authApi = {
  login: async (credentials: { email: string; password: string }) => {
    return api.post<any, ApiResponse<{ token: string; user: User; organization?: Organization }>>('/auth/login', credentials);
  },

  register: async (payload: { email: string; password: string; name: string }) => {
    return api.post<any, ApiResponse<{ token: string; user: User }>>('/auth/register', payload);
  },

  registerWithOrg: async (payload: {
    email: string;
    password: string;
    name: string;
    orgName: string;
  }) => {
    return api.post<any, ApiResponse<{ token: string; user: User; organization?: Organization; org?: Organization }>>(
      '/auth/register-with-org',
      {
        ...payload,
        companyName: payload.orgName,
      }
    );
  },

  getMe: async () => {
    return api.get<any, ApiResponse<User>>('/auth/me');
  },

  getGoogleAuthUrl: async () => {
    return api.get<any, ApiResponse<{ url: string }>>('/auth/google/url');
  },

  getOutlookAuthUrl: async () => {
    return api.get<any, ApiResponse<{ url: string }>>('/auth/outlook/url');
  },

  sendMagicLink: async (email: string) => {
    return api.post<any, ApiResponse<{ message: string }>>('/auth/magic-link/send', { email });
  },

  verifyMagicLink: async (email: string, token: string) => {
    return api.post<any, ApiResponse<{ token: string; user: User }>>('/auth/magic-link/verify', {
      email,
      token,
    });
  },
};
