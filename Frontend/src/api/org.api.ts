import { api } from '../lib/axios';
import { ApiResponse, Organization, OrgMember } from '../types';

export interface CreateOrgPayload {
  companyName: string;
  name?: string;
  phone?: string;
  plan?: string;
}

export interface UpdateOrgPayload {
  companyName?: string;
  name?: string;
  phone?: string;
  plan?: string;
}

export interface AddOrgMemberPayload {
  userId?: number;
  email?: string;
  role?: 'owner' | 'admin' | 'member';
  password?: string;
}

export const orgApi = {
  // Get all orgs the user is associated with
  getAll: async () => {
    return api.get<any, ApiResponse<Organization[]>>('/orgs');
  },

  // Get user's orgs with member role info
  getMyOrgs: async () => {
    return api.get<any, ApiResponse<any[]>>('/org-members/my-orgs');
  },

  // Get org by ID
  getOrgById: async (id: number) => {
    return api.get<any, ApiResponse<Organization>>(`/orgs/${id}`);
  },

  // Create a new organization
  createOrg: async (payload: CreateOrgPayload) => {
    return api.post<any, ApiResponse<{ org?: Organization; token?: string } & Organization>>(
      '/orgs',
      payload
    );
  },

  // Update existing organization
  updateOrg: async (id: number, payload: UpdateOrgPayload) => {
    return api.put<any, ApiResponse<Organization>>(`/orgs/${id}`, payload);
  },

  // Delete organization
  deleteOrg: async (id: number) => {
    return api.delete<any, ApiResponse<{ message?: string; org?: Organization }>>(`/orgs/${id}`);
  },

  // Get members of an organization
  getOrgMembers: async (orgId: number) => {
    return api.get<any, ApiResponse<OrgMember[]>>(`/org-members/${orgId}/members`);
  },

  // Add / invite a member to an organization
  addOrgMember: async (orgId: number, payload: AddOrgMemberPayload) => {
    return api.post<any, ApiResponse<OrgMember>>(`/org-members/${orgId}/members`, payload);
  },

  // Update a member's role
  updateMemberRole: async (
    orgId: number,
    userId: number,
    role: 'owner' | 'admin' | 'member'
  ) => {
    return api.patch<any, ApiResponse<OrgMember>>(
      `/org-members/${orgId}/members/${userId}`,
      { role }
    );
  },

  // Remove member or leave organization
  removeMember: async (orgId: number, userId: number) => {
    return api.delete<any, ApiResponse<{ message: string }>>(
      `/org-members/${orgId}/members/${userId}`
    );
  },
};
