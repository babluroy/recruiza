import { z } from 'zod';

export const addMemberSchema = z.object({
  userId: z.number(),
  role: z.enum(['owner', 'admin', 'member']).optional().default('member'),
});

export const updateRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member']),
});
