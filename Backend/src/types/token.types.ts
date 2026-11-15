export interface InterviewFeedbackTokenPayload {
  purpose: 'interview_feedback';
  interviewId: number;
  interviewerId: number;
  interviewerEmail: string;
}
