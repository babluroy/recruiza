import { z } from 'zod';
import {
  employmentTypeSchema,
  interviewRoundSchema,
} from './shared.validations';

export const normalizeInterviewerIds = (body: any) => {
  if (!body || typeof body !== 'object') return body;
  if (body.interviewerIds !== undefined) return body;
  if (Array.isArray(body.interviewers)) {
    const extracted = body.interviewers.map((item: any) => {
      if (typeof item === 'number' || typeof item === 'string') return item;
      if (item && typeof item === 'object') return item.interviewerId ?? item.id;
      return item;
    });
    return { ...body, interviewerIds: extracted };
  }
  return body;
};

export const interviewerIdsSchema = z
  .array(z.coerce.number().int().positive('Each interviewerId must be a positive integer'));

export const createJobPostSchema = z.preprocess(
  normalizeInterviewerIds,
  z.object({
    orgId: z.coerce.number().int().positive().optional(),
    title: z.string().min(1, 'Title is required'),
    description: z.string().min(1, 'Description is required'),
    skills: z.string().optional().nullable(),
    minExperienceYears: z.coerce.number().int().min(0).optional().default(0),
    noticePeriod: z.string().optional().nullable(),
    salary: z.string().optional().nullable(),
    salaryRange: z.string().optional().nullable(),
    location: z.string().optional().nullable(),
    employmentType: employmentTypeSchema.optional().default('Full Time'),
    status: z.enum(['draft', 'published', 'closed']).optional().default('draft'),
    interviewRounds: z.coerce.number().int().min(1).optional(),
    hideSalary: z.boolean().optional().default(false),
    applicationDeadline: z.coerce.date().optional().nullable(),
    publishedAt: z.coerce.date().optional().nullable(),
    closedAt: z.coerce.date().optional().nullable(),
    rounds: z.array(interviewRoundSchema).optional(),
    interviewerIds: interviewerIdsSchema.optional(),
  })
);

export const updateJobPostSchema = z.preprocess(
  normalizeInterviewerIds,
  z.object({
    title: z.string().min(1).optional(),
    description: z.string().min(1).optional(),
    skills: z.string().optional().nullable(),
    minExperienceYears: z.coerce.number().int().min(0).optional().nullable(),
    noticePeriod: z.string().optional().nullable(),
    salary: z.string().optional().nullable(),
    salaryRange: z.string().optional().nullable(),
    location: z.string().optional().nullable(),
    employmentType: employmentTypeSchema.optional(),
    status: z.enum(['draft', 'published', 'closed']).optional(),
    interviewRounds: z.coerce.number().int().min(1).optional(),
    hideSalary: z.boolean().optional(),
    applicationDeadline: z.coerce.date().optional().nullable(),
    publishedAt: z.coerce.date().optional().nullable(),
    closedAt: z.coerce.date().optional().nullable(),
    rounds: z.array(interviewRoundSchema).optional(),
    interviewerIds: interviewerIdsSchema.optional(),
  })
);
