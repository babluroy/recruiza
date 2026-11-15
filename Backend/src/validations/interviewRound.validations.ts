import { z } from 'zod';
import {
  ROUND_STATUSES,
  ROUND_RESULTS,
  ROUND_SCORES,
} from '../constants';

export const roundStatusSchema = z.enum(ROUND_STATUSES);
export const roundResultSchema = z.enum(ROUND_RESULTS);
export const roundScoreSchema = z.enum(ROUND_SCORES);

export const createInterviewRoundSchema = z.object({
  roundId: z.coerce.number().int().positive().optional(),
  roundNumber: z.coerce.number().int().positive().optional().default(1),
  name: z.string().trim().optional(),
  interviewerId: z.coerce.number().int().positive().optional().nullable(),
  status: roundStatusSchema.optional().default('pending'),
  result: roundResultSchema.optional().default('pending'),
  score: roundScoreSchema.optional().nullable(),
  scheduledAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  feedback: z.string().optional().nullable(),
});

export const updateInterviewRoundSchema = z.object({
  interviewerId: z.coerce.number().int().positive().optional().nullable(),
  status: roundStatusSchema.optional(),
  result: roundResultSchema.optional(),
  score: roundScoreSchema.optional().nullable(),
  scheduledAt: z.coerce.date().optional().nullable(),
  completedAt: z.coerce.date().optional().nullable(),
  feedback: z.string().optional().nullable(),
});
