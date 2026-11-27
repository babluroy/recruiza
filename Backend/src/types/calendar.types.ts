import { interviews, jobApplications, interviewers, jobPosts } from '../db_schemas';

export interface CalendarAttendee {
  name: string;
  email: string;
}

export interface CreateCalendarEventParams {
  title: string;
  description: string;
  scheduledAt: Date;
  durationMinutes: number;
  candidate: CalendarAttendee;
  interviewer: CalendarAttendee;
  location?: string;
  meetingLink?: string;
  feedbackUrl?: string;
}

export interface CalendarSyncSummary {
  interviewId: number;
  scheduledAt: Date;
  durationMinutes: number;
  meetingLink?: string | null;
  webLinks: {
    googleAddUrl: string;
    outlookAddUrl: string;
    office365AddUrl: string;
  };
  icsData: string;
}

export interface InterviewFullDetails {
  interview: typeof interviews.$inferSelect;
  candidate: typeof jobApplications.$inferSelect;
  interviewer: typeof interviewers.$inferSelect;
  jobPost: typeof jobPosts.$inferSelect;
  roundName: string;
}
