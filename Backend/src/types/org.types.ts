export interface CreateOrgInput {
  companyName: string;
  phone?: string;
  plan?: string;
}

export interface UpdateOrgInput {
  companyName?: string;
  phone?: string;
  plan?: string;
}
