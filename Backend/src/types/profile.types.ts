export interface CreateProfileInput {
  userId: number;
  name: string;
  phone?: string;
}

export interface UpdateProfileInput {
  name?: string;
  phone?: string;
}
