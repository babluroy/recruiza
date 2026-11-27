export interface AddOrgMemberInput {
  userId: number;
  orgId: number;
  role?: string;
}

export interface UpdateOrgMemberRoleInput {
  role: string;
}
