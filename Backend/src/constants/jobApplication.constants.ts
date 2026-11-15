export const APPLICATION_STATUSES = [
  'applied',
  'screening',
  'in_review',
  'interviewing',
  'offered',
  'hired',
  'rejected',
  'ai_rejected',
  'ai_in_progress',
  'manual_review_needed',
  'ai_accepted',
  'accepted',
] as const;

export const ROUND_STATUSES = [
  'pending',
  'scheduled',
  'in_progress',
  'completed',
  'cancelled',
] as const;

export const ROUND_RESULTS = [
  'pending',
  'passed',
  'failed',
  'rejected',
  'skipped',
] as const;

export const ROUND_SCORES = ['Poor', 'Average', 'Good', 'Excellent'] as const;

export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export type RoundStatus = (typeof ROUND_STATUSES)[number];
export type RoundResult = (typeof ROUND_RESULTS)[number];
export type RoundScore = (typeof ROUND_SCORES)[number];
