import { eq, and, inArray, asc, desc, count, sql } from 'drizzle-orm';
import {
  db,
  interviewers,
  jobPostInterviewers,
  jobRoundInterviewers,
  jobPosts,
  jobApplications,
  jobInterviewRounds,
  applicationInterviewRounds,
  interviews,
  InterviewerAvailabilitySlot,
} from '../db_schemas';
import { sanitizeMeetingLink, autoCancelScheduledInterviewsForApplication } from './calendar.service';

type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

const ACTIVE_INTERVIEW_STATUSES = ['scheduled', 'confirmed', 'in_progress'] as const;
const ACTIVE_ROUND_STATUSES = ['scheduled', 'in_progress'] as const;

const DAY_NAME_TO_INDEX: Record<string, number> = {
  sun: 0,
  sunday: 0,
  mon: 1,
  monday: 1,
  tue: 2,
  tuesday: 2,
  wed: 3,
  wednesday: 3,
  thu: 4,
  thursday: 4,
  fri: 5,
  friday: 5,
  sat: 6,
  saturday: 6,
};

const parseTimeToMinutes = (hhmm: string): number | null => {
  const match = hhmm.trim().match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/);
  if (!match) return null;
  const hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  if (hours < 0 || hours > 24 || mins < 0 || mins > 59) return null;
  return hours * 60 + mins;
};

const parseUtcDateAndTime = (dateStr: string, timeStr: string): Date | null => {
  const timeMatch = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?$/);
  if (!timeMatch) return null;
  const hh = timeMatch[1].padStart(2, '0');
  const mm = timeMatch[2].padStart(2, '0');
  const ss = (timeMatch[3] || '00').padStart(2, '0');
  const parsed = new Date(`${dateStr.trim()}T${hh}:${mm}:${ss}.000Z`);
  return isNaN(parsed.getTime()) ? null : parsed;
};

export const isSlotWithinAvailability = (
  slotStart: Date,
  durationMinutes: number,
  availability: InterviewerAvailabilitySlot[] | null | undefined
): boolean => {
  // Null / undefined means no explicit window restrictions were configured (conflict check still applies)
  if (availability === null || availability === undefined) {
    return true;
  }

  // Explicitly empty array means the interviewer has no available slots
  if (!Array.isArray(availability) || availability.length === 0) {
    return false;
  }

  const slotStartMs = slotStart.getTime();
  const slotEndMs = slotStartMs + durationMinutes * 60_000;

  for (const entry of availability) {
    if (!entry || typeof entry !== 'object') continue;

    if ('slot' in entry && typeof entry.slot === 'string') {
      const availStart = new Date(entry.slot);
      if (isNaN(availStart.getTime())) continue;
      const availDuration = entry.durationMinutes ?? Math.max(durationMinutes, 60);
      const availStartMs = availStart.getTime();
      const availEndMs = availStartMs + availDuration * 60_000;
      if (slotStartMs >= availStartMs && slotEndMs <= availEndMs) {
        return true;
      }
      continue;
    }

    if ('date' in entry && typeof entry.date === 'string') {
      const availStart = parseUtcDateAndTime(entry.date, entry.startTime);
      const availEnd = parseUtcDateAndTime(entry.date, entry.endTime);
      if (!availStart || !availEnd) continue;
      if (slotStartMs >= availStart.getTime() && slotEndMs <= availEnd.getTime()) {
        return true;
      }
      continue;
    }

    if ('dayOfWeek' in entry) {
      const targetDay =
        typeof entry.dayOfWeek === 'number'
          ? entry.dayOfWeek
          : DAY_NAME_TO_INDEX[String(entry.dayOfWeek).trim().toLowerCase()];

      if (targetDay === undefined || targetDay < 0 || targetDay > 6) continue;

      const availStartMins = parseTimeToMinutes(entry.startTime);
      const availEndMins = parseTimeToMinutes(entry.endTime);
      if (availStartMins === null || availEndMins === null) continue;

      const slotEnd = new Date(slotEndMs);

      // Check 1: Local / system timezone (matches when user & browser set local working hours)
      const localDay = slotStart.getDay();
      const localStartMins = slotStart.getHours() * 60 + slotStart.getMinutes();
      const localEndMins = localStartMins + durationMinutes;
      if (
        localDay === targetDay &&
        (slotEnd.getDay() === targetDay || localEndMins === 1440) &&
        localStartMins >= availStartMins &&
        localEndMins <= availEndMins
      ) {
        return true;
      }

      // Check 2: UTC timezone
      const utcDay = slotStart.getUTCDay();
      const utcStartMins = slotStart.getUTCHours() * 60 + slotStart.getUTCMinutes();
      const utcEndMins = utcStartMins + durationMinutes;
      if (
        utcDay === targetDay &&
        (slotEnd.getUTCDay() === targetDay || utcEndMins === 1440) &&
        utcStartMins >= availStartMins &&
        utcEndMins <= availEndMins
      ) {
        return true;
      }

      continue;
    }

    if ('startTime' in entry && 'endTime' in entry) {
      const availStart = new Date(entry.startTime);
      const availEnd = new Date(entry.endTime);
      if (isNaN(availStart.getTime()) || isNaN(availEnd.getTime())) continue;
      if (slotStartMs >= availStart.getTime() && slotEndMs <= availEnd.getTime()) {
        return true;
      }
    }
  }

  return false;
};

const intervalsOverlap = (startA: number, endA: number, startB: number, endB: number): boolean =>
  startA < endB && startB < endA;

const doesRoleMatchJob = (roles: string[], jobTitle: string): boolean => {
  const titleLower = jobTitle.trim().toLowerCase();
  return roles.some((role) => {
    const r = role.trim().toLowerCase();
    return r.length > 0 && (titleLower.includes(r) || r.includes(titleLower));
  });
};

export const isAiScreeningRound = (round: {
  name?: string | null;
  title?: string | null;
  type?: string | null;
} | null | undefined): boolean => {
  if (!round) return false;
  const title = (round.title || '').trim().toLowerCase();
  const name = (round.name || '').trim().toLowerCase();
  const type = (round.type || '').trim().toLowerCase();

  return (
    title === 'screening' ||
    title === 'ai_interview' ||
    title === 'ai_screening' ||
    type === 'ai_interview' ||
    type === 'screening' ||
    name.includes('screening') ||
    name.includes('ai review') ||
    name.includes('ai interview') ||
    name.includes('resume screening')
  );
};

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

export const scheduleFirstRoundInterview = async (
  tx: DbTx,
  params: {
    applicationId: number;
    jobPostId: number;
    preferredSlots: string[] | null | undefined;
  }
): Promise<ScheduleFirstRoundResult> => {
  const [jobPost] = await tx
    .select({
      id: jobPosts.id,
      title: jobPosts.title,
    })
    .from(jobPosts)
    .where(eq(jobPosts.id, params.jobPostId))
    .limit(1);

  if (!jobPost) {
    throw new Error(`Job post with ID ${params.jobPostId} does not exist`);
  }

  // 1. Identify target first human interview round
  const appRounds = await tx
    .select({
      id: applicationInterviewRounds.id,
      roundId: applicationInterviewRounds.roundId,
      roundNumber: applicationInterviewRounds.roundNumber,
      status: applicationInterviewRounds.status,
      scheduledAt: applicationInterviewRounds.scheduledAt,
      interviewerId: applicationInterviewRounds.interviewerId,
      roundName: jobInterviewRounds.name,
      roundTitle: jobInterviewRounds.title,
      durationMinutes: jobInterviewRounds.durationMinutes,
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .where(eq(applicationInterviewRounds.applicationId, params.applicationId))
    .orderBy(asc(applicationInterviewRounds.roundNumber));

  // Find the first pending round that is a human interview (not an AI screening round)
  let targetRound = appRounds.find(
    (r) =>
      r.status === 'pending' &&
      !isAiScreeningRound({ name: r.roundName, title: r.roundTitle })
  );

  // If no pending human round was found, check for any pending round
  if (!targetRound) {
    targetRound = appRounds.find((r) => r.status === 'pending');
  }

  // Fallback if all rounds are completed/non-pending: pick the first human round or lowest round
  if (!targetRound && appRounds.length > 0) {
    targetRound =
      appRounds.find((r) => !isAiScreeningRound({ name: r.roundName, title: r.roundTitle })) ||
      appRounds[0];
  }

  if (!targetRound) {
    // If no rounds exist at all, ensure a Round 1 exists in jobInterviewRounds & applicationInterviewRounds
    let [jobRound1] = await tx
      .select()
      .from(jobInterviewRounds)
      .where(
        and(
          eq(jobInterviewRounds.jobPostId, params.jobPostId),
          eq(jobInterviewRounds.roundNumber, 1)
        )
      )
      .limit(1);

    if (!jobRound1) {
      [jobRound1] = await tx
        .insert(jobInterviewRounds)
        .values({
          jobPostId: params.jobPostId,
          roundNumber: 1,
          name: 'Technical Assessment',
          title: 'technical',
          durationMinutes: 60,
        })
        .returning();
    }

    const [createdAppRound] = await tx
      .insert(applicationInterviewRounds)
      .values({
        applicationId: params.applicationId,
        roundId: jobRound1.id,
        roundNumber: jobRound1.roundNumber,
        status: 'pending',
        result: 'pending',
      })
      .returning();

    targetRound = {
      id: createdAppRound.id,
      roundId: createdAppRound.roundId,
      roundNumber: createdAppRound.roundNumber,
      status: createdAppRound.status,
      scheduledAt: createdAppRound.scheduledAt,
      interviewerId: createdAppRound.interviewerId,
      roundName: jobRound1.name,
      roundTitle: jobRound1.title,
      durationMinutes: jobRound1.durationMinutes,
    };
  }

  const durationMinutes = targetRound.durationMinutes ?? 60;
  const roundName = targetRound.roundName || `Interview Round ${targetRound.roundNumber}`;

  // 2. Idempotency check: if an active interview already exists for this application & round, return it
  const [existingInterview] = await tx
    .select()
    .from(interviews)
    .where(
      and(
        eq(interviews.applicationId, params.applicationId),
        eq(interviews.roundNumber, targetRound.roundNumber),
        inArray(interviews.status, [...ACTIVE_INTERVIEW_STATUSES])
      )
    )
    .limit(1);

  if (existingInterview) {
    const [assignedInterviewer] = await tx
      .select({
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      })
      .from(interviewers)
      .where(eq(interviewers.id, existingInterview.interviewerId))
      .limit(1);

    return {
      scheduled: true,
      newlyScheduled: false,
      status: 'already_scheduled',
      message: 'First-round interview is already scheduled',
      interview: existingInterview,
      interviewer: assignedInterviewer || null,
      round: {
        id: targetRound.id,
        roundNumber: targetRound.roundNumber,
        name: roundName,
        durationMinutes,
      },
      jobTitle: jobPost.title,
    };
  }

  // 3. Fetch interviewers assigned to this job post & lock their rows to prevent double-booking
  const assignedLinks = await tx
    .select({ interviewerId: jobPostInterviewers.interviewerId })
    .from(jobPostInterviewers)
    .where(eq(jobPostInterviewers.jobPostId, params.jobPostId));

  const assignedIds = assignedLinks.map((l) => l.interviewerId);

  // Check if target round has specific assigned interviewers in jobRoundInterviewers
  let roundAssignedEmails: string[] = [];
  if (targetRound.roundId) {
    const roundLinks = await tx
      .select({ email: jobRoundInterviewers.interviewerEmail })
      .from(jobRoundInterviewers)
      .where(eq(jobRoundInterviewers.roundId, targetRound.roundId));
    roundAssignedEmails = roundLinks.map((r) => r.email.trim().toLowerCase());
  }

  if (assignedIds.length === 0) {
    return {
      scheduled: false,
      newlyScheduled: false,
      status: 'no_interviewers_assigned',
      message: 'No interviewers are assigned to this job post',
      interview: null,
      interviewer: null,
      round: {
        id: targetRound.id,
        roundNumber: targetRound.roundNumber,
        name: roundName,
        durationMinutes,
      },
      jobTitle: jobPost.title,
    };
  }

  // Lock eligible active interviewer rows for update inside this transaction
  const eligibleInterviewers = await tx
    .select()
    .from(interviewers)
    .where(
      and(
        inArray(interviewers.id, assignedIds),
        eq(interviewers.isActive, true)
      )
    )
    .for('update');

  if (eligibleInterviewers.length === 0) {
    return {
      scheduled: false,
      newlyScheduled: false,
      status: 'no_interviewers_assigned',
      message: 'No active interviewers are assigned to this job post',
      interview: null,
      interviewer: null,
      round: {
        id: targetRound.id,
        roundNumber: targetRound.roundNumber,
        name: roundName,
        durationMinutes,
      },
      jobTitle: jobPost.title,
    };
  }

  // 4. Parse & sort candidate's preferred slots chronologically (closest first)
  const rawSlots = params.preferredSlots ?? [];
  const nowMs = Date.now();
  const parsedSlots = rawSlots
    .map((s) => new Date(s))
    .filter((d) => !isNaN(d.getTime()) && d.getTime() >= nowMs)
    .sort((a, b) => a.getTime() - b.getTime());

  if (parsedSlots.length === 0) {
    return {
      scheduled: false,
      newlyScheduled: false,
      status: 'no_preferred_slots',
      message: 'Candidate has no upcoming preferred interview slots',
      interview: null,
      interviewer: null,
      round: {
        id: targetRound.id,
        roundNumber: targetRound.roundNumber,
        name: roundName,
        durationMinutes,
      },
      jobTitle: jobPost.title,
    };
  }

  // 5. Fetch all active interviews & manually scheduled rounds for eligible interviewers
  const eligibleIds = eligibleInterviewers.map((i) => i.id);

  const existingBookings = await tx
    .select({
      interviewerId: interviews.interviewerId,
      scheduledAt: interviews.scheduledAt,
      durationMinutes: interviews.durationMinutes,
    })
    .from(interviews)
    .where(
      and(
        inArray(interviews.interviewerId, eligibleIds),
        inArray(interviews.status, [...ACTIVE_INTERVIEW_STATUSES])
      )
    );

  const existingRoundBookings = await tx
    .select({
      interviewerId: applicationInterviewRounds.interviewerId,
      scheduledAt: applicationInterviewRounds.scheduledAt,
      durationMinutes: jobInterviewRounds.durationMinutes,
    })
    .from(applicationInterviewRounds)
    .leftJoin(
      jobInterviewRounds,
      eq(applicationInterviewRounds.roundId, jobInterviewRounds.id)
    )
    .where(
      and(
        inArray(applicationInterviewRounds.interviewerId, eligibleIds),
        inArray(applicationInterviewRounds.status, [...ACTIVE_ROUND_STATUSES])
      )
    );

  const bookingsByInterviewer = new Map<number, Array<{ start: number; end: number }>>();
  for (const id of eligibleIds) {
    bookingsByInterviewer.set(id, []);
  }

  for (const b of existingBookings) {
    const start = b.scheduledAt.getTime();
    const end = start + (b.durationMinutes || 60) * 60_000;
    bookingsByInterviewer.get(b.interviewerId)?.push({ start, end });
  }

  for (const rb of existingRoundBookings) {
    if (!rb.interviewerId || !rb.scheduledAt) continue;
    const start = rb.scheduledAt.getTime();
    const end = start + (rb.durationMinutes || 60) * 60_000;
    bookingsByInterviewer.get(rb.interviewerId)?.push({ start, end });
  }

  // 6. Match closest candidate slot with an available eligible interviewer
  for (const candidateSlot of parsedSlots) {
    const slotStartMs = candidateSlot.getTime();
    const slotEndMs = slotStartMs + durationMinutes * 60_000;

    const availableForSlot = eligibleInterviewers.filter((interviewer) => {
      if (!isSlotWithinAvailability(candidateSlot, durationMinutes, interviewer.availability)) {
        return false;
      }

      const bookings = bookingsByInterviewer.get(interviewer.id) || [];
      const hasConflict = bookings.some((b) =>
        intervalsOverlap(slotStartMs, slotEndMs, b.start, b.end)
      );

      return !hasConflict;
    });

    if (availableForSlot.length === 0) {
      continue;
    }

    // Prefer round-specific assigned interviewer, then role-matched interviewer, then fewest active bookings, then lowest ID
    availableForSlot.sort((a, b) => {
      if (roundAssignedEmails.length > 0) {
        const aRoundMatch = roundAssignedEmails.includes(a.email.trim().toLowerCase()) ? 0 : 1;
        const bRoundMatch = roundAssignedEmails.includes(b.email.trim().toLowerCase()) ? 0 : 1;
        if (aRoundMatch !== bRoundMatch) return aRoundMatch - bRoundMatch;
      }

      const aMatch = doesRoleMatchJob(a.roles || [], jobPost.title) ? 0 : 1;
      const bMatch = doesRoleMatchJob(b.roles || [], jobPost.title) ? 0 : 1;
      if (aMatch !== bMatch) return aMatch - bMatch;

      const aCount = bookingsByInterviewer.get(a.id)?.length ?? 0;
      const bCount = bookingsByInterviewer.get(b.id)?.length ?? 0;
      if (aCount !== bCount) return aCount - bCount;

      return a.id - b.id;
    });

    const selectedInterviewer = availableForSlot[0];

    // 7. Persist scheduled interview & update round status
    const [createdInterview] = await tx
      .insert(interviews)
      .values({
        applicationId: params.applicationId,
        applicationRoundId: targetRound.id,
        jobPostId: params.jobPostId,
        interviewerId: selectedInterviewer.id,
        roundNumber: targetRound.roundNumber,
        scheduledAt: candidateSlot,
        durationMinutes,
        status: 'scheduled',
        candidateNotified: false,
        interviewerNotified: false,
        notes: `Automatically scheduled for ${roundName}`,
      })
      .returning();

    await tx
      .update(applicationInterviewRounds)
      .set({
        interviewerId: selectedInterviewer.id,
        status: 'scheduled',
        scheduledAt: candidateSlot,
        updatedAt: new Date(),
      })
      .where(eq(applicationInterviewRounds.id, targetRound.id));

    await tx
      .update(jobApplications)
      .set({
        status: 'interviewing',
        currentRoundNumber: targetRound.roundNumber,
        updatedAt: new Date(),
      })
      .where(eq(jobApplications.id, params.applicationId));

    return {
      scheduled: true,
      newlyScheduled: true,
      status: 'scheduled',
      message: `${roundName} scheduled successfully`,
      interview: createdInterview,
      interviewer: {
        id: selectedInterviewer.id,
        name: selectedInterviewer.name,
        email: selectedInterviewer.email,
        roles: selectedInterviewer.roles,
      },
      round: {
        id: targetRound.id,
        roundNumber: targetRound.roundNumber,
        name: roundName,
        durationMinutes,
      },
      jobTitle: jobPost.title,
    };
  }

  // 6b. Fallback: If no strict recurring availability window matched (e.g. candidate picked from 5-day picker or cross-timezone),
  // schedule with an eligible interviewer who has NO calendar booking conflict on that slot!
  for (const candidateSlot of parsedSlots) {
    const slotStartMs = candidateSlot.getTime();
    const slotEndMs = slotStartMs + durationMinutes * 60_000;

    const conflictFreeInterviewers = eligibleInterviewers.filter((interviewer) => {
      const bookings = bookingsByInterviewer.get(interviewer.id) || [];
      const hasConflict = bookings.some((b) =>
        intervalsOverlap(slotStartMs, slotEndMs, b.start, b.end)
      );
      return !hasConflict;
    });

    if (conflictFreeInterviewers.length === 0) {
      continue;
    }

    conflictFreeInterviewers.sort((a, b) => {
      if (targetRound.interviewerId === a.id) return -1;
      if (targetRound.interviewerId === b.id) return 1;
      const aCount = bookingsByInterviewer.get(a.id)?.length ?? 0;
      const bCount = bookingsByInterviewer.get(b.id)?.length ?? 0;
      if (aCount !== bCount) return aCount - bCount;
      return a.id - b.id;
    });

    const selectedInterviewer = conflictFreeInterviewers[0];

    const [createdInterview] = await tx
      .insert(interviews)
      .values({
        applicationId: params.applicationId,
        applicationRoundId: targetRound.id,
        jobPostId: params.jobPostId,
        interviewerId: selectedInterviewer.id,
        roundNumber: targetRound.roundNumber,
        scheduledAt: candidateSlot,
        durationMinutes,
        status: 'scheduled',
        candidateNotified: false,
        interviewerNotified: false,
        notes: `Automatically scheduled for ${roundName}`,
      })
      .returning();

    await tx
      .update(applicationInterviewRounds)
      .set({
        interviewerId: selectedInterviewer.id,
        status: 'scheduled',
        scheduledAt: candidateSlot,
        updatedAt: new Date(),
      })
      .where(eq(applicationInterviewRounds.id, targetRound.id));

    await tx
      .update(jobApplications)
      .set({
        status: 'interviewing',
        currentRoundNumber: targetRound.roundNumber,
        updatedAt: new Date(),
      })
      .where(eq(jobApplications.id, params.applicationId));

    return {
      scheduled: true,
      newlyScheduled: true,
      status: 'scheduled',
      message: `${roundName} scheduled successfully`,
      interview: createdInterview,
      interviewer: {
        id: selectedInterviewer.id,
        name: selectedInterviewer.name,
        email: selectedInterviewer.email,
        roles: selectedInterviewer.roles,
      },
      round: {
        id: targetRound.id,
        roundNumber: targetRound.roundNumber,
        name: roundName,
        durationMinutes,
      },
      jobTitle: jobPost.title,
    };
  }

  // No mutually available slot found — handle gracefully without creating a conflicting interview
  return {
    scheduled: false,
    newlyScheduled: false,
    status: 'no_available_slot',
    message:
      'No assigned interviewer is available within the candidate preferred interview slots',
    interview: null,
    interviewer: null,
    round: {
      id: targetRound.id,
      roundNumber: targetRound.roundNumber,
      name: roundName,
      durationMinutes,
    },
    jobTitle: jobPost.title,
  };
};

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

export const getAllInterviews = async (filters: GetInterviewsFilter = {}) => {
  const page = Math.max(1, filters.page || 1);
  const limit = Math.min(100, Math.max(1, filters.limit || 20));
  const offset = (page - 1) * limit;

  const conditions = [];
  if (filters.orgId !== undefined) {
    conditions.push(eq(jobPosts.orgId, filters.orgId));
  }
  if (filters.jobPostId !== undefined) {
    conditions.push(eq(interviews.jobPostId, filters.jobPostId));
  }
  if (filters.applicationId !== undefined) {
    conditions.push(eq(interviews.applicationId, filters.applicationId));
  }
  if (filters.interviewerId !== undefined) {
    conditions.push(eq(interviews.interviewerId, filters.interviewerId));
  }
  if (filters.status) {
    conditions.push(eq(interviews.status, filters.status as any));
  }
  if (filters.result) {
    conditions.push(eq(interviews.result, filters.result as any));
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const countQuery = db
    .select({ total: count() })
    .from(interviews)
    .innerJoin(jobPosts, eq(interviews.jobPostId, jobPosts.id));
  const [{ total }] = whereClause ? await countQuery.where(whereClause) : await countQuery;

  const dataQuery = db
    .select({
      id: interviews.id,
      applicationId: interviews.applicationId,
      applicationRoundId: interviews.applicationRoundId,
      jobPostId: interviews.jobPostId,
      interviewerId: interviews.interviewerId,
      roundNumber: interviews.roundNumber,
      scheduledAt: interviews.scheduledAt,
      durationMinutes: interviews.durationMinutes,
      status: interviews.status,
      result: interviews.result,
      score: interviews.score,
      feedback: interviews.feedback,
      completedAt: interviews.completedAt,
      feedbackSubmittedBy: interviews.feedbackSubmittedBy,
      candidateNotified: interviews.candidateNotified,
      interviewerNotified: interviews.interviewerNotified,
      meetingLink: interviews.meetingLink,
      calendarIcsUid: interviews.calendarIcsUid,
      calendarSyncStatus: interviews.calendarSyncStatus,
      notes: interviews.notes,
      createdAt: interviews.createdAt,
      updatedAt: interviews.updatedAt,
      jobTitle: jobPosts.title,
      candidate: {
        id: jobApplications.id,
        name: jobApplications.name,
        email: jobApplications.email,
      },
      interviewer: {
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      },
    })
    .from(interviews)
    .leftJoin(jobPosts, eq(interviews.jobPostId, jobPosts.id))
    .leftJoin(jobApplications, eq(interviews.applicationId, jobApplications.id))
    .leftJoin(interviewers, eq(interviews.interviewerId, interviewers.id));

  const items = whereClause
    ? await dataQuery.where(whereClause).orderBy(desc(interviews.scheduledAt)).limit(limit).offset(offset)
    : await dataQuery.orderBy(desc(interviews.scheduledAt)).limit(limit).offset(offset);

  const totalPages = Math.ceil(total / limit) || 1;

  const cleanedItems = items.map((item) => ({
    ...item,
    candidateName: item.candidate?.name || undefined,
    candidateEmail: item.candidate?.email || undefined,
    interviewerName: item.interviewer?.name || undefined,
    meetingLink: sanitizeMeetingLink(item.meetingLink),
  }));

  return {
    interviews: cleanedItems,
    pagination: {
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  };
};

export const getInterviewById = async (id: number) => {
  const [interview] = await db
    .select({
      id: interviews.id,
      applicationId: interviews.applicationId,
      applicationRoundId: interviews.applicationRoundId,
      jobPostId: interviews.jobPostId,
      interviewerId: interviews.interviewerId,
      roundNumber: interviews.roundNumber,
      scheduledAt: interviews.scheduledAt,
      durationMinutes: interviews.durationMinutes,
      status: interviews.status,
      result: interviews.result,
      score: interviews.score,
      feedback: interviews.feedback,
      completedAt: interviews.completedAt,
      feedbackSubmittedBy: interviews.feedbackSubmittedBy,
      candidateNotified: interviews.candidateNotified,
      interviewerNotified: interviews.interviewerNotified,
      meetingLink: interviews.meetingLink,
      calendarIcsUid: interviews.calendarIcsUid,
      calendarSyncStatus: interviews.calendarSyncStatus,
      notes: interviews.notes,
      createdAt: interviews.createdAt,
      updatedAt: interviews.updatedAt,
      jobTitle: jobPosts.title,
      candidate: {
        id: jobApplications.id,
        name: jobApplications.name,
        email: jobApplications.email,
      },
      interviewer: {
        id: interviewers.id,
        name: interviewers.name,
        email: interviewers.email,
        roles: interviewers.roles,
      },
    })
    .from(interviews)
    .leftJoin(jobPosts, eq(interviews.jobPostId, jobPosts.id))
    .leftJoin(jobApplications, eq(interviews.applicationId, jobApplications.id))
    .leftJoin(interviewers, eq(interviews.interviewerId, interviewers.id))
    .where(eq(interviews.id, id))
    .limit(1);

  if (interview) {
    return {
      ...interview,
      candidateName: interview.candidate?.name || undefined,
      candidateEmail: interview.candidate?.email || undefined,
      interviewerName: interview.interviewer?.name || undefined,
      meetingLink: sanitizeMeetingLink(interview.meetingLink),
    };
  }

  return null;
};

export const getInterviewAuthContext = async (id: number) => {
  const [row] = await db
    .select({
      id: interviews.id,
      status: interviews.status,
      interviewerId: interviews.interviewerId,
      interviewerEmail: interviewers.email,
      orgId: jobPosts.orgId,
    })
    .from(interviews)
    .innerJoin(interviewers, eq(interviews.interviewerId, interviewers.id))
    .innerJoin(jobPosts, eq(interviews.jobPostId, jobPosts.id))
    .where(eq(interviews.id, id))
    .limit(1);

  return row || null;
};

export interface SubmitInterviewFeedbackInput {
  result: 'pending' | 'passed' | 'failed' | 'rejected' | 'skipped';
  score?: 'Poor' | 'Average' | 'Good' | 'Excellent' | null;
  feedback: string;
  completedAt?: Date | null;
  submittedBy: string;
}

export const submitInterviewFeedback = async (
  interviewId: number,
  input: SubmitInterviewFeedbackInput
) => {
  return await db.transaction(async (tx) => {
    const [interview] = await tx
      .select()
      .from(interviews)
      .where(eq(interviews.id, interviewId))
      .limit(1);

    if (!interview) {
      throw new Error(`Interview with ID ${interviewId} not found`);
    }

    if (interview.status === 'cancelled') {
      throw new Error('Cannot submit feedback for a cancelled interview');
    }

    const completedAt = input.completedAt ?? new Date();

    let effectiveResult = input.result;
    if (!effectiveResult || effectiveResult === 'pending') {
      effectiveResult = input.score === 'Poor' ? 'failed' : 'passed';
    }

    const [updatedInterview] = await tx
      .update(interviews)
      .set({
        status: 'completed',
        result: effectiveResult,
        score: input.score ?? null,
        feedback: input.feedback,
        completedAt,
        feedbackSubmittedBy: input.submittedBy,
        updatedAt: new Date(),
      })
      .where(eq(interviews.id, interviewId))
      .returning();

    // Sync linked application_interview_rounds row
    let updatedRound: any = null;
    if (interview.applicationRoundId) {
      const [roundRow] = await tx
        .update(applicationInterviewRounds)
        .set({
          status: 'completed',
          result: effectiveResult,
          score: input.score ?? null,
          feedback: input.feedback,
          completedAt,
          updatedAt: new Date(),
        })
        .where(eq(applicationInterviewRounds.id, interview.applicationRoundId))
        .returning();
      updatedRound = roundRow || null;
    } else {
      const [roundRow] = await tx
        .update(applicationInterviewRounds)
        .set({
          status: 'completed',
          result: effectiveResult,
          score: input.score ?? null,
          feedback: input.feedback,
          completedAt,
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(applicationInterviewRounds.applicationId, interview.applicationId),
            eq(applicationInterviewRounds.roundNumber, interview.roundNumber)
          )
        )
        .returning();
      updatedRound = roundRow || null;
    }

    // ATS workflow progression on job_applications
    let updatedApplication: any = null;
    if (effectiveResult === 'passed' || effectiveResult === 'skipped') {
      const allRounds = await tx
        .select()
        .from(applicationInterviewRounds)
        .where(eq(applicationInterviewRounds.applicationId, interview.applicationId))
        .orderBy(asc(applicationInterviewRounds.roundNumber));

      const nextRound = allRounds.find((r) => r.roundNumber > interview.roundNumber);
      if (nextRound) {
        const [appRow] = await tx
          .update(jobApplications)
          .set({
            currentRoundNumber: nextRound.roundNumber,
            status: 'interviewing',
            updatedAt: new Date(),
          })
          .where(eq(jobApplications.id, interview.applicationId))
          .returning();
        updatedApplication = appRow || null;
      } else {
        // All interview rounds are now passed; mark application ready for final hiring decision
        const [appRow] = await tx
          .update(jobApplications)
          .set({
            status: 'in_review',
            updatedAt: new Date(),
          })
          .where(eq(jobApplications.id, interview.applicationId))
          .returning();
        updatedApplication = appRow || null;
      }
    } else if (effectiveResult === 'failed' || effectiveResult === 'rejected') {
      const [appRow] = await tx
        .update(jobApplications)
        .set({
          status: 'rejected',
          rejectedAtRound: interview.roundNumber,
          updatedAt: new Date(),
        })
        .where(eq(jobApplications.id, interview.applicationId))
        .returning();
      updatedApplication = appRow || null;

      await autoCancelScheduledInterviewsForApplication(
        interview.applicationId,
        `Interview round ${interview.roundNumber} resulted in ${effectiveResult}`,
        tx
      );
    }

    if (!updatedApplication) {
      const [appRow] = await tx
        .select()
        .from(jobApplications)
        .where(eq(jobApplications.id, interview.applicationId))
        .limit(1);
      updatedApplication = appRow || null;
    }

    return {
      interview: updatedInterview,
      round: updatedRound,
      application: updatedApplication,
    };
  });
};

