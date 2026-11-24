import { z } from 'zod';
import {
  APPLICATION_STATUSES,
} from '../constants';

export const applicationStatusSchema = z.enum(APPLICATION_STATUSES);

export const normalizePreferredSlotItem = (item: unknown): unknown => {
  if (item instanceof Date) return item.toISOString();
  if (typeof item === 'string') return item.trim();
  if (item && typeof item === 'object') {
    const obj = item as Record<string, any>;
    const direct = obj.startTime ?? obj.dateTime ?? obj.datetime ?? obj.slot;
    if (typeof direct === 'string') return direct.trim();
    if (typeof obj.date === 'string' && typeof (obj.time ?? obj.startTime) === 'string') {
      const timeStr = String(obj.time ?? obj.startTime).trim();
      const normalizedTime = /^\d{1,2}:\d{2}$/.test(timeStr) ? `${timeStr}:00` : timeStr;
      return `${obj.date.trim()}T${normalizedTime}Z`;
    }
  }
  return item;
};

export const parsePreferredSlotsInput = (raw: unknown): unknown => {
  let value = raw;
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.startsWith('[')) {
      try {
        value = JSON.parse(trimmed);
      } catch {
        return raw;
      }
    }
  }
  if (!Array.isArray(value)) return value;
  return value.map(normalizePreferredSlotItem);
};

export const preferredSlotsSchema = z.preprocess(
  parsePreferredSlotsInput,
  z
    .array(
      z
        .string()
        .refine((val) => !isNaN(new Date(val).getTime()), {
          message: 'Each preferred slot must be a valid date and time',
        })
        .transform((val) => new Date(val).toISOString())
    )
    .min(1, 'At least 1 preferred interview date and time slot is required')
    .max(3, 'At most 3 preferred interview slots can be selected')
    .superRefine((slots, ctx) => {
      const now = new Date();
      const maxDate = new Date(now);
      maxDate.setDate(maxDate.getDate() + 5);
      maxDate.setHours(23, 59, 59, 999);

      const seen = new Set<number>();

      slots.forEach((slotIso, index) => {
        const slotDate = new Date(slotIso);
        const ts = slotDate.getTime();

        if (seen.has(ts)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index],
            message: 'Preferred interview slots must be distinct',
          });
        }
        seen.add(ts);

        if (ts < now.getTime()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index],
            message: 'Preferred interview slots cannot be in the past',
          });
        } else if (ts > maxDate.getTime()) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: [index],
            message: 'Preferred interview slots must fall within the next 5 days starting from today',
          });
        }
      });
    })
);

export const createJobApplicationSchema = z.preprocess(
  (body: any) => {
    if (!body || typeof body !== 'object') return body;
    let preferredSlots = body.preferredSlots ?? body.preferredInterviewSlots;
    if (typeof preferredSlots === 'string' && preferredSlots.trim().startsWith('[')) {
      try {
        preferredSlots = JSON.parse(preferredSlots);
      } catch {
        // keep as is
      }
    }
    // If not provided or empty array, generate 3 default slots in the next 1-3 business days
    if (!preferredSlots || (Array.isArray(preferredSlots) && preferredSlots.length === 0)) {
      const now = new Date();
      const d1 = new Date(now);
      d1.setDate(d1.getDate() + 1);
      d1.setHours(10, 0, 0, 0);
      const d2 = new Date(now);
      d2.setDate(d2.getDate() + 2);
      d2.setHours(14, 0, 0, 0);
      const d3 = new Date(now);
      d3.setDate(d3.getDate() + 3);
      d3.setHours(16, 0, 0, 0);
      preferredSlots = [d1.toISOString(), d2.toISOString(), d3.toISOString()];
    }
    return {
      ...body,
      preferredSlots,
    };
  },
  z.object({
    jobPostId: z.coerce.number().int().positive('jobPostId must be a positive integer'),
    name: z.string().trim().min(1, 'Candidate name is required'),
    email: z.string().trim().toLowerCase().email('Valid email address is required'),
    phone: z.string().trim().optional().nullable(),
    resumeUrl: z.string().trim().min(1, 'Resume is required'),
    currentCity: z.string().trim().optional().nullable(),
    currentSalary: z.string().trim().optional().nullable(),
    expectedSalary: z.string().trim().optional().nullable(),
    experienceYears: z.string().trim().optional().nullable(),
    portfolioUrl: z.string().trim().optional().nullable(),
    linkedinUrl: z.string().trim().optional().nullable(),
    preferredSlots: preferredSlotsSchema,
  })
);

export const updateJobApplicationSchema = z.preprocess(
  (body: any) => {
    if (!body || typeof body !== 'object') return body;
    const copy = { ...body };
    if (copy.preferredSlots === undefined && copy.preferredInterviewSlots !== undefined) {
      copy.preferredSlots = copy.preferredInterviewSlots;
    }
    return copy;
  },
  z.object({
    name: z.string().trim().min(1).optional(),
    email: z.string().trim().toLowerCase().email().optional(),
    phone: z.string().trim().optional().nullable(),
    resumeUrl: z.string().trim().min(1).optional(),
    currentCity: z.string().trim().optional().nullable(),
    currentSalary: z.string().trim().optional().nullable(),
    expectedSalary: z.string().trim().optional().nullable(),
    experienceYears: z.string().trim().optional().nullable(),
    portfolioUrl: z.string().trim().optional().nullable(),
    linkedinUrl: z.string().trim().optional().nullable(),
    preferredSlots: preferredSlotsSchema.optional(),
    status: applicationStatusSchema.optional(),
    currentRoundNumber: z.coerce.number().int().positive().optional(),
    rejectedAtRound: z.coerce.number().int().positive().optional().nullable(),
    aiMatchScore: z.coerce.number().int().min(0).max(100).optional().nullable(),
    aiScreeningSummary: z.string().optional().nullable(),
  })
);

export const updateJobApplicationStatusSchema = z.object({
  status: applicationStatusSchema,
  rejectedAtRound: z.coerce.number().int().positive().optional().nullable(),
  currentRoundNumber: z.coerce.number().int().positive().optional(),
});

export const aiScreeningResultSchema = z.object({
  applicationId: z.coerce.number().int().positive().optional(),
  aiMatchScore: z.coerce.number().int().min(0).max(100),
  status: applicationStatusSchema,
  matchedSkills: z.array(z.string()).optional().default([]),
  missingSkills: z.array(z.string()).optional().default([]),
  aiScreeningSummary: z.string().trim().min(1, 'aiScreeningSummary is required'),
});

export const finalizeDecisionSchema = z.object({
  decision: z.enum(['selected', 'offered', 'hired', 'rejected']),
  notes: z.string().trim().optional().nullable(),
});
