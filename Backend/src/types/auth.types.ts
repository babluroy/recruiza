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
