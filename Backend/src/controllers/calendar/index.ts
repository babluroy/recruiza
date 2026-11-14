import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  syncInterviewCalendarEvents,
  cancelInterviewCalendarEvents,
  getInterviewFullDetails,
  generateGoogleCalendarAddUrl,
  generateOutlookAddUrl,
  generateIcsCalendar,
  sanitizeMeetingLink,
} from '../../services/calendar.service';

// ==========================================
// INTERVIEW CALENDAR SYNC & EVENT CONTROLLERS
// ==========================================

export const syncInterviewCalendar = async (req: Request, res: Response) => {
  try {
    const interviewId = parseInt(req.params.interviewId as string, 10);
    if (isNaN(interviewId)) {
      return sendError(res, 400, 'Invalid interview ID');
    }

    const details = await getInterviewFullDetails(interviewId);
    if (!details) {
      return sendError(res, 404, 'Interview not found');
    }

    const orgId = req.orgId || req.user?.orgId;
    if (orgId && details.jobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this interview');
    }

    const summary = await syncInterviewCalendarEvents(interviewId);
    return sendSuccess(res, 200, 'Interview calendar event synchronized successfully', summary);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to synchronize interview calendar', error);
  }
};

export const getInterviewCalendarLinks = async (req: Request, res: Response) => {
  try {
    const interviewId = parseInt(req.params.interviewId as string, 10);
    if (isNaN(interviewId)) {
      return sendError(res, 400, 'Invalid interview ID');
    }

    const details = await getInterviewFullDetails(interviewId);
    if (!details) {
      return sendError(res, 404, 'Interview not found');
    }

    const orgId = req.orgId || req.user?.orgId;
    if (orgId && details.jobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this interview');
    }

    const { interview, candidate, interviewer, jobPost, roundName } = details;

    const title = `Interview: ${jobPost.title} - ${roundName} (${candidate.name})`;
    const description = `Position: ${jobPost.title}\nRound: ${roundName}\nCandidate: ${candidate.name} (${candidate.email})\nInterviewer: ${interviewer.name} (${interviewer.email})\nScheduled: ${interview.scheduledAt.toUTCString()}`;
    const meetingLink =
      sanitizeMeetingLink(interview.meetingLink, { id: interview.id, jobTitle: jobPost.title }) ||
      process.env.DEFAULT_MEETING_URL ||
      `https://meet.jit.si/interview-${interview.id}`;

    const googleAddUrl = generateGoogleCalendarAddUrl({
      title,
      description: `${description}\n\nMeeting: ${meetingLink}`,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      location: meetingLink,
      addEmails: [candidate.email, interviewer.email],
    });

    const outlookAddUrl = generateOutlookAddUrl({
      title,
      description: `${description}\n\nMeeting: ${meetingLink}`,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      location: meetingLink,
      toEmail: candidate.email,
      mode: 'live',
    });

    const office365AddUrl = generateOutlookAddUrl({
      title,
      description: `${description}\n\nMeeting: ${meetingLink}`,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      location: meetingLink,
      toEmail: candidate.email,
      mode: 'office365',
    });

    return sendSuccess(res, 200, 'Interview calendar links retrieved', {
      interviewId,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      meetingLink,
      calendarProvider: interview.calendarProvider,
      calendarSyncStatus: interview.calendarSyncStatus,
      webLinks: {
        googleAddUrl,
        outlookAddUrl,
        office365AddUrl,
      },
      icsDownloadUrl: `/api/calendar/export/${interviewId}.ics`,
    });
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve calendar links', error);
  }
};

export const exportInterviewIcs = async (req: Request, res: Response) => {
  try {
    const param = req.params.interviewId;
    const rawParam = Array.isArray(param) ? param[0] : param;
    const rawId = (rawParam || '').replace(/\.ics$/i, '');
    const interviewId = parseInt(rawId, 10);
    if (isNaN(interviewId)) {
      return sendError(res, 400, 'Invalid interview ID');
    }

    const details = await getInterviewFullDetails(interviewId);
    if (!details) {
      return sendError(res, 404, 'Interview not found');
    }

    const { interview, candidate, interviewer, jobPost, roundName } = details;

    const title = `Interview: ${jobPost.title} - ${roundName} (${candidate.name})`;
    const description = `Position: ${jobPost.title}\nRound: ${roundName}\nCandidate: ${candidate.name} (${candidate.email})\nInterviewer: ${interviewer.name} (${interviewer.email})\nTime: ${interview.scheduledAt.toUTCString()}`;
    const meetingLink =
      sanitizeMeetingLink(interview.meetingLink, { id: interview.id, jobTitle: jobPost.title }) ||
      process.env.DEFAULT_MEETING_URL ||
      `https://meet.jit.si/interview-${interview.id}`;

    const uid =
      interview.calendarIcsUid ||
      `interview-${interview.id}-${Date.now()}@ai-hr-recruiter.com`;

    const icsContent = generateIcsCalendar({
      uid,
      title,
      description: `${description}\n\nJoin Meeting: ${meetingLink}`,
      scheduledAt: interview.scheduledAt,
      durationMinutes: interview.durationMinutes,
      candidate: { name: candidate.name, email: candidate.email },
      interviewer: { name: interviewer.name, email: interviewer.email },
      location: meetingLink,
      method: interview.status === 'cancelled' ? 'CANCEL' : 'REQUEST',
      sequence: 0,
    });

    res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="interview-${interviewId}.ics"`
    );
    return res.status(200).send(icsContent);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to export iCalendar file', error);
  }
};

export const cancelInterviewCalendar = async (req: Request, res: Response) => {
  try {
    const interviewId = parseInt(req.params.interviewId as string, 10);
    if (isNaN(interviewId)) {
      return sendError(res, 400, 'Invalid interview ID');
    }

    const details = await getInterviewFullDetails(interviewId);
    if (!details) {
      return sendError(res, 404, 'Interview not found');
    }

    const orgId = req.orgId || req.user?.orgId;
    if (orgId && details.jobPost.orgId !== orgId) {
      return sendError(res, 403, 'Forbidden: You do not have access to this interview');
    }

    const result = await cancelInterviewCalendarEvents(interviewId);
    return sendSuccess(res, 200, 'Interview calendar event cancelled successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to cancel interview calendar event', error);
  }
};
