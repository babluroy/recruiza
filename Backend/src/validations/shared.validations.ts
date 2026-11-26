import { z } from 'zod';
import { EMPLOYMENT_TYPES } from '../constants';

export const availabilitySlotSchema = z.union([
  z
    .object({
      startTime: z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid startTime'),
      endTime: z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid endTime'),
    })
    .refine((val) => new Date(val.endTime) > new Date(val.startTime), {
      message: 'endTime must be after startTime',
    }),
  z.object({
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date must be YYYY-MM-DD'),
    startTime: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, 'startTime must be HH:mm'),
    endTime: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, 'endTime must be HH:mm'),
  }),
  z.object({
    dayOfWeek: z.union([z.number().int().min(0).max(6), z.string().min(3)]),
    startTime: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, 'startTime must be HH:mm'),
    endTime: z.string().regex(/^\d{1,2}:\d{2}(:\d{2})?$/, 'endTime must be HH:mm'),
  }),
  z.object({
    slot: z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid slot datetime'),
    durationMinutes: z.coerce.number().int().positive().optional(),
  }),
]);

export const normalizeRoles = (raw: unknown): unknown => {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (trimmed.startsWith('[')) {
      try {
        return JSON.parse(trimmed);
      } catch {
        return raw;
      }
    }
    return trimmed
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return raw;
};

export const rolesArraySchema = z.preprocess(
  normalizeRoles,
  z
    .array(z.string().trim().min(1, 'Role name cannot be empty'))
    .min(1, 'At least one qualified role/position is required')
);

export const normalizeEmploymentType = (val: unknown) => {
  if (typeof val !== 'string') return val;
  const cleaned = val.trim().toLowerCase().replace(/[-_]/g, ' ');
  const matched = EMPLOYMENT_TYPES.find(
    (type) => type.toLowerCase() === cleaned
  );
  return matched || val;
};

export const employmentTypeSchema = z.preprocess(
  normalizeEmploymentType,
  z.enum(EMPLOYMENT_TYPES)
);

export const roundInterviewerSchema = z.preprocess(
  (val: any) => {
    if (typeof val === 'number') return { interviewerId: val };
    if (typeof val === 'string') {
      if (val.includes('@')) return { interviewerEmail: val.trim().toLowerCase() };
      const num = parseInt(val, 10);
      if (!isNaN(num)) return { interviewerId: num };
    }
    if (val && typeof val === 'object') {
      const id = val.interviewerId ?? val.id;
      const email = val.interviewerEmail ?? val.email;
      return {
        ...(id !== undefined ? { interviewerId: Number(id) } : {}),
        ...(email !== undefined ? { interviewerEmail: String(email).trim().toLowerCase() } : {}),
      };
    }
    return val;
  },
  z
    .object({
      interviewerId: z.coerce.number().int().positive().optional(),
      interviewerEmail: z.string().email().optional(),
    })
    .refine((data) => data.interviewerId !== undefined || data.interviewerEmail !== undefined, {
      message: 'Each round interviewer must specify either interviewerId or interviewerEmail',
    })
);

export const interviewRoundSchema = z.preprocess(
  (val: any) => {
    if (!val || typeof val !== 'object') return val;
    let rawInterviewers = val.interviewers ?? val[' '] ?? val.interviewer;
    if (rawInterviewers && !Array.isArray(rawInterviewers)) {
      rawInterviewers = [rawInterviewers];
    }
    const roundInterviewers = Array.isArray(rawInterviewers) ? [...rawInterviewers] : [];
    if (Array.isArray(val.interviewerIds)) {
      for (const id of val.interviewerIds) {
        roundInterviewers.push({ interviewerId: id });
      }
    }

    let normalizedType = val.type;
    if (typeof normalizedType === 'string') {
      normalizedType = normalizedType.trim().toLowerCase().replace(/[\s-]+/g, '_');
    }

    return { ...val, type: normalizedType, interviewers: roundInterviewers };
  },
  z.object({
    roundNumber: z.coerce.number().int().positive('roundNumber must be a positive number'),
    name: z.string().min(1, 'Round name is required'),
    title: z.string().optional(),
    type: z.string().optional().default('technical'),
    description: z.string().optional().nullable(),
    durationMinutes: z.coerce.number().int().positive().default(45).optional(),
    interviewers: z.array(roundInterviewerSchema).optional().default([]),
  })
);
