export interface SendEmailInput {
  to: string;
  subject: string;
  html: string;
  text: string;
  icalEvent?: {
    content: string;
    filename?: string;
    method?: 'REQUEST' | 'CANCEL';
  };
}

export interface SendEmailResult {
  sent: boolean;
  mode: 'resend' | 'smtp' | 'console';
  to: string;
  subject: string;
  error?: string;
}

export interface InterviewConfirmationEmailPayload {
  candidateName: string;
  candidateEmail: string;
  interviewerName: string;
  interviewerEmail: string;
  jobTitle: string;
  roundName: string;
  roundNumber: number;
  scheduledAt: Date;
  durationMinutes: number;
  status: string;
  feedbackUrl?: string;
  meetingLink?: string;
  googleCalendarUrl?: string;
  outlookCalendarUrl?: string;
  office365CalendarUrl?: string;
  icsData?: string;
  isRescheduled?: boolean;
}

export interface CandidateDecisionEmailPayload {
  candidateName: string;
  candidateEmail: string;
  jobTitle: string;
  decisionStatus: 'offered' | 'hired' | 'rejected';
  notes?: string | null;
}

export interface TeamMemberInvitationEmailPayload {
  toEmail: string;
  orgName: string;
  role: string;
  inviterEmail?: string;
  password?: string;
  loginUrl?: string;
}
