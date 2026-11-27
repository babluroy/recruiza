import { InterviewerAvailabilitySlot } from '../db_schemas';

export interface CreateInterviewerInput {
  orgId?: number | null;
  name: string;
  email: string;
  roles: string[];
  availability?: InterviewerAvailabilitySlot[] | null;
  isActive?: boolean;
}

export interface UpdateInterviewerInput {
  name?: string;
  email?: string;
  roles?: string[];
  availability?: InterviewerAvailabilitySlot[] | null;
  isActive?: boolean;
}

export interface GetInterviewersFilter {
  orgId?: number;
  role?: string;
  search?: string;
  isActive?: boolean;
  page?: number;
  limit?: number;
}
