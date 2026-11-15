import { z } from 'zod';

export const createOrgSchema = z.object({
  companyName: z.string().min(1, 'Company name is required'),
  phone: z.string().optional(),
  plan: z.string().optional().default('free'),
});

export const updateOrgSchema = z.object({
  companyName: z.string().min(1).optional(),
  phone: z.string().optional(),
  plan: z.string().optional(),
});
