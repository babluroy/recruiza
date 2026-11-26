import { eq, and, inArray } from 'drizzle-orm';
import { config } from '../config/env';
import {
  db,
  interviews,
  interviewers,
  jobApplications,
  jobPosts,
  jobInterviewRounds,
  applicationInterviewRounds,
} from '../db_schemas';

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

export const sanitizeMeetingLink = (
  link: string | null | undefined,
  fallbackContext?: { id: number; jobTitle?: string | null }
): string | null => {
  if (!link || link.trim() === 'https://meet.google.com/new') {
    if (process.env.DEFAULT_MEETING_URL) {
      return process.env.DEFAULT_MEETING_URL;
    }
    if (fallbackContext?.id) {
      const slug = (fallbackContext.jobTitle || 'interview')
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '');
      return `https://meet.jit.si/interview-${fallbackContext.id}-${slug}`;
    }
    return null;
  }
  try {
    const parsed = new URL(link);
    parsed.searchParams.delete('authuser');
    const cleaned = parsed.toString().replace(/\/$/, '');
    if (cleaned === 'https://meet.google.com/new') {
      return sanitizeMeetingLink(null, fallbackContext);
    }
    return cleaned;
  } catch {
    const cleaned = link.replace(/[?&]authuser=[^&]+/, '').replace(/\?$/, '');
    if (cleaned === 'https://meet.google.com/new') {
      return sanitizeMeetingLink(null, fallbackContext);
    }
    return cleaned;
  }
};

const formatCalendarDate = (date: Date): string =>
  date
    .toISOString()
    .replace(/[-:]/g, '')
    .replace(/\.\d{3}/, '');

export const generateGoogleCalendarAddUrl = (params: {
  title: string;
  description: string;
  scheduledAt: Date;
  durationMinutes: number;
  location?: string;
  addEmails?: string[];
}): string => {
  const startStr = formatCalendarDate(params.scheduledAt);
  const endStr = formatCalendarDate(
    new Date(params.scheduledAt.getTime() + params.durationMinutes * 60_000)
  );

  const url = new URL('https://calendar.google.com/calendar/render');
  url.searchParams.set('action', 'TEMPLATE');
  url.searchParams.set('text', params.title);
  url.searchParams.set('dates', `${startStr}/${endStr}`);
  url.searchParams.set('details', params.description);

  if (params.location) {
    url.searchParams.set('location', params.location);
  }

  if (params.addEmails && params.addEmails.length > 0) {
    url.searchParams.set('add', params.addEmails.join(','));
  }

  return url.toString();
};

export const generateOutlookAddUrl = (params: {
  title: string;
  description: string;
  scheduledAt: Date;
  durationMinutes: number;
  location?: string;
  toEmail?: string;
  mode?: 'live' | 'office365';
}): string => {
  const host =
    params.mode === 'office365' ? 'outlook.office.com' : 'outlook.live.com';
  const startIso = params.scheduledAt.toISOString();
  const endIso = new Date(
    params.scheduledAt.getTime() + params.durationMinutes * 60_000
  ).toISOString();

  const url = new URL(`https://${host}/calendar/0/deeplink/compose`);
  url.searchParams.set('path', '/calendar/action/compose');
  url.searchParams.set('rru', 'addevent');
  url.searchParams.set('subject', params.title);
  url.searchParams.set('startdt', startIso);
  url.searchParams.set('enddt', endIso);
  url.searchParams.set('body', params.description);

  if (params.location) {
    url.searchParams.set('location', params.location);
  }

  if (params.toEmail) {
    url.searchParams.set('to', params.toEmail);
  }

  return url.toString();
};

const escapeIcsText = (str: string): string =>
  str
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');

export const generateIcsCalendar = (params: {
  uid: string;
  title: string;
  description: string;
  scheduledAt: Date;
  durationMinutes: number;
  candidate: CalendarAttendee;
  interviewer: CalendarAttendee;
  location?: string;
  method?: 'REQUEST' | 'CANCEL';
  sequence?: number;
}): string => {
  const method = params.method || 'REQUEST';
  const sequence = params.sequence ?? 0;
  const startStr = formatCalendarDate(params.scheduledAt);
  const endStr = formatCalendarDate(
    new Date(params.scheduledAt.getTime() + params.durationMinutes * 60_000)
  );
  const stampStr = formatCalendarDate(new Date());

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//AI HR Recruiter Agent//Calendar Service//EN',
    'CALSCALE:GREGORIAN',
    `METHOD:${method}`,
    'BEGIN:VEVENT',
    `UID:${params.uid}`,
    `DTSTAMP:${stampStr}`,
    `SEQUENCE:${sequence}`,
    `STATUS:${method === 'CANCEL' ? 'CANCELLED' : 'CONFIRMED'}`,
    `DTSTART:${startStr}`,
    `DTEND:${endStr}`,
    `SUMMARY:${escapeIcsText(params.title)}`,
    `DESCRIPTION:${escapeIcsText(params.description)}`,
    ...(params.location ? [`LOCATION:${escapeIcsText(params.location)}`] : []),
    `ORGANIZER;CN=AI HR Recruiter:mailto:${config.smtp.from.replace(/.*<([^>]+)>.*/, '$1')}`,
    `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE;CN=${escapeIcsText(
      params.candidate.name
    )}:mailto:${params.candidate.email}`,
    `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=ACCEPTED;CN=${escapeIcsText(
      params.interviewer.name
    )}:mailto:${params.interviewer.email}`,
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    `DESCRIPTION:Reminder: ${escapeIcsText(params.title)}`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ];

  return lines.join('\r\n');
};

export interface InterviewFullDetails {
  interview: typeof interviews.$inferSelect;
  candidate: typeof jobApplications.$inferSelect;
  interviewer: typeof interviewers.$inferSelect;
  jobPost: typeof jobPosts.$inferSelect;
  roundName: string;
}

export const getInterviewFullDetails = async (
  interviewId: number
): Promise<InterviewFullDetails | null> => {
  const [interview] = await db
    .select()
    .from(interviews)
    .where(eq(interviews.id, interviewId))
    .limit(1);

  if (!interview) return null;

  const [candidate] = await db
    .select()
    .from(jobApplications)
    .where(eq(jobApplications.id, interview.applicationId))
    .limit(1);

  const [interviewer] = await db
    .select()
    .from(interviewers)
    .where(eq(interviewers.id, interview.interviewerId))
    .limit(1);

  const [jobPost] = await db
    .select()
    .from(jobPosts)
    .where(eq(jobPosts.id, interview.jobPostId))
    .limit(1);

  if (!candidate || !interviewer || !jobPost) return null;

  let roundName = `Round ${interview.roundNumber}`;
  if (interview.applicationRoundId) {
    const [roundRow] = await db
      .select({ name: jobInterviewRounds.name })
      .from(applicationInterviewRounds)
      .leftJoin(
        jobInterviewRounds,
        eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
      )
      .where(eq(applicationInterviewRounds.id, interview.applicationRoundId))
      .limit(1);
    if (roundRow?.name) roundName = roundRow.name;
  }

  return {
    interview,
    candidate,
    interviewer,
    jobPost,
    roundName,
  };
};

/**
 * Synchronizes an interview: creates dedicated video meeting link,
 * generates 1-click web links and iCalendar (.ics) invite data,
 * and updates the database.
 */
export const syncInterviewCalendarEvents = async (
  interviewId: number
): Promise<CalendarSyncSummary> => {
  const details = await getInterviewFullDetails(interviewId);
  if (!details) {
    throw new Error(`Interview with ID ${interviewId} not found`);
  }

  const { interview, candidate, interviewer, jobPost, roundName } = details;

  const title = `Interview: ${jobPost.title} - ${roundName} (${candidate.name})`;
  const description = [
    `Position: ${jobPost.title}`,
    `Round: Round ${interview.roundNumber} - ${roundName}`,
    `Duration: ${interview.durationMinutes} minutes`,
    `Candidate: ${candidate.name} (${candidate.email})`,
    `Interviewer: ${interviewer.name} (${interviewer.email})`,
    `Scheduled Time (UTC): ${interview.scheduledAt.toUTCString()}`,
    '',
    `Resume: ${candidate.resumeUrl}`,
    ...(candidate.portfolioUrl ? [`Portfolio: ${candidate.portfolioUrl}`] : []),
    ...(candidate.linkedinUrl ? [`LinkedIn: ${candidate.linkedinUrl}`] : []),
    '',
    'Scheduled via AI HR Recruiter Agent',
  ].join('\n');

  const uid =
    interview.calendarIcsUid ||
    `interview-${interview.id}-${Date.now()}@ai-hr-recruiter.com`;

  const slug = (jobPost.title || 'interview')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  let activeMeetingLink =
    sanitizeMeetingLink(interview.meetingLink, {
      id: interview.id,
      jobTitle: jobPost.title,
    }) || undefined;

  if (!activeMeetingLink || activeMeetingLink === 'https://meet.google.com/new') {
    activeMeetingLink =
      process.env.DEFAULT_MEETING_URL ||
      `https://meet.jit.si/interview-${interview.id}-${slug}`;
  }

  // 1. Generate 1-click web Add links for browser
  const googleAddUrl = generateGoogleCalendarAddUrl({
    title,
    description: `${description}\n\nJoin Meeting: ${activeMeetingLink}`,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    location: activeMeetingLink,
    addEmails: [candidate.email, interviewer.email],
  });

  const outlookAddUrl = generateOutlookAddUrl({
    title,
    description: `${description}\n\nJoin Meeting: ${activeMeetingLink}`,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    location: activeMeetingLink,
    toEmail: candidate.email,
    mode: 'live',
  });

  const office365AddUrl = generateOutlookAddUrl({
    title,
    description: `${description}\n\nJoin Meeting: ${activeMeetingLink}`,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    location: activeMeetingLink,
    toEmail: candidate.email,
    mode: 'office365',
  });

  // 2. Generate RFC 5545 iCalendar data (.ics)
  const icsData = generateIcsCalendar({
    uid,
    title,
    description: `${description}\n\nJoin Meeting: ${activeMeetingLink}`,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    candidate: { name: candidate.name, email: candidate.email },
    interviewer: { name: interviewer.name, email: interviewer.email },
    location: activeMeetingLink,
    method: 'REQUEST',
    sequence: 0,
  });

  // 3. Persist meeting link & calendar sync status
  await db
    .update(interviews)
    .set({
      meetingLink: activeMeetingLink,
      calendarIcsUid: uid,
      calendarSyncStatus: 'synced',
      updatedAt: new Date(),
    })
    .where(eq(interviews.id, interviewId));

  if (interview.applicationRoundId) {
    await db
      .update(applicationInterviewRounds)
      .set({
        meetingLink: activeMeetingLink,
        updatedAt: new Date(),
      })
      .where(eq(applicationInterviewRounds.id, interview.applicationRoundId));
  }

  return {
    interviewId,
    scheduledAt: interview.scheduledAt,
    durationMinutes: interview.durationMinutes,
    meetingLink: activeMeetingLink,
    webLinks: {
      googleAddUrl,
      outlookAddUrl,
      office365AddUrl,
    },
    icsData,
  };
};

/**
 * Cancels interview event in database.
 */
export const cancelInterviewCalendarEvents = async (
  interviewId: number,
  tx?: any
): Promise<{ cancelled: boolean }> => {
  const client = tx || db;
  await client
    .update(interviews)
    .set({
      calendarSyncStatus: 'none',
      status: 'cancelled',
      updatedAt: new Date(),
    })
    .where(eq(interviews.id, interviewId));

  return { cancelled: true };
};

/**
 * Automatically cancels all scheduled or in-progress interviews for a candidate
 * when they are rejected (or otherwise decided), and cancels any linked calendar events.
 */
export const autoCancelScheduledInterviewsForApplication = async (
  applicationId: number,
  reason: string = 'Candidate application rejected',
  existingTx?: any
): Promise<number[]> => {
  const runner = async (tx: any) => {
    // 1. Find all active/scheduled interviews for this candidate
    const activeInterviews = await tx
      .select({
        id: interviews.id,
        applicationRoundId: interviews.applicationRoundId,
        notes: interviews.notes,
      })
      .from(interviews)
      .where(
        and(
          eq(interviews.applicationId, applicationId),
          inArray(interviews.status, ['scheduled', 'in_progress'])
        )
      );

    const cancelledIds: number[] = [];

    for (const interview of activeInterviews) {
      const cancelNote = interview.notes
        ? `${interview.notes} | Cancelled: ${reason}`
        : `Cancelled: ${reason}`;

      await tx
        .update(interviews)
        .set({
          status: 'cancelled',
          calendarSyncStatus: 'none',
          notes: cancelNote,
          updatedAt: new Date(),
        })
        .where(eq(interviews.id, interview.id));

      if (interview.applicationRoundId) {
        await tx
          .update(applicationInterviewRounds)
          .set({
            status: 'cancelled',
            updatedAt: new Date(),
          })
          .where(eq(applicationInterviewRounds.id, interview.applicationRoundId));
      }

      cancelledIds.push(interview.id);
    }

    // 2. Also cancel any application_interview_rounds for this application that are still marked 'scheduled'
    await tx
      .update(applicationInterviewRounds)
      .set({
        status: 'cancelled',
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(applicationInterviewRounds.applicationId, applicationId),
          eq(applicationInterviewRounds.status, 'scheduled')
        )
      );

    return cancelledIds;
  };

  return existingTx ? await runner(existingTx) : await db.transaction(runner);
};
