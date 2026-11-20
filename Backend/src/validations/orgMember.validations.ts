import { z } from 'zod';

export const addMemberSchema = z
  .object({
    userId: z.coerce.number().optional(),
    email: z.string().email().optional(),
    role: z.enum(['owner', 'admin', 'member']).optional().default('member'),
  })
  .refine((data) => data.userId !== undefined || data.email !== undefined, {
    message: 'Either userId or email is required',
  });

export const updateRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member']),
});
