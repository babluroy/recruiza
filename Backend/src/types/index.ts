export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: any;
  timestamp: string;
}

export interface Candidate {
  id: string;
  name: string;
  email: string;
  role: string;
  status: 'applied' | 'screening' | 'interviewed' | 'hired' | 'rejected';
  createdAt: Date;
}

export interface AuthUser {
  id: number;
  email: string;
  role: string;
  orgId: number;
  avatarUrl?: string | null;
  authProvider: 'local' | 'google' | 'outlook' | 'email_id' | string;
  emailVerified: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface AuthTokenPayload {
  userId: number;
  email: string;
  role: string;
  orgId: number;
  authProvider: string;
}



