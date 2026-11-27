export interface ScheduleFirstRoundResult {
  scheduled: boolean;
  newlyScheduled: boolean;
  status:
    | 'scheduled'
    | 'already_scheduled'
    | 'no_interviewers_assigned'
    | 'no_preferred_slots'
    | 'no_available_slot';
  message: string;
  interview: any | null;
  interviewer: {
    id: number;
    name: string;
    email: string;
    roles: string[];
  } | null;
  round: {
    id: number;
    roundNumber: number;
    name: string;
    durationMinutes: number;
  } | null;
  jobTitle: string;
}

export interface GetInterviewsFilter {
  orgId?: number;
  jobPostId?: number;
  applicationId?: number;
  interviewerId?: number;
  status?: string;
  result?: string;
  page?: number;
  limit?: number;
}

export interface SubmitInterviewFeedbackInput {
  result: 'pending' | 'passed' | 'failed' | 'rejected' | 'skipped';
  score?: 'Poor' | 'Average' | 'Good' | 'Excellent' | null;
  feedback: string;
  completedAt?: Date | null;
  submittedBy: string;
}
