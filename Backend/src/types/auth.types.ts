export interface AuthUser {
  id: number;
  email: string;
  avatarUrl?: string | null;
  authProvider: 'local' | 'google' | 'outlook' | 'email_id' | string;
  emailVerified: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthTokenPayload {
  userId: number;
  email: string;
  authProvider: string;
  role?: string;
  orgId?: number | null;
}

export interface AuthResponseData {
  user: AuthUser;
  token: string;
}

export interface RegisterWithOrgInput {
  email: string;
  password: string;
  companyName: string;
  phone?: string;
  plan?: string;
}

export interface RegisterWithOrgResponse extends AuthResponseData {
  org: { id: number; companyName: string; plan: string | null };
}

export interface OAuthUserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  emailVerified: boolean;
  provider: 'google' | 'outlook';
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
}
