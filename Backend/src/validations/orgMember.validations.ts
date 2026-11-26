import { z } from 'zod';

export const addMemberSchema = z
  .preprocess(
    (body: any) => {
      if (body && typeof body === 'object') {
        const rawEmail = typeof body.email === 'string' ? body.email.trim() : body.email;
        if (rawEmail && !body.userId && /^\d+$/.test(rawEmail)) {
          return {
            ...body,
            userId: Number(rawEmail),
            email: undefined,
          };
        }
        return {
          ...body,
          ...(rawEmail ? { email: rawEmail } : {}),
        };
      }
      return body;
    },
    z.object({
      userId: z.coerce.number().optional(),
      email: z.string().email('Invalid email address').optional(),
      role: z.enum(['owner', 'admin', 'member']).optional().default('member'),
      password: z.string().min(6, 'Password must be at least 6 characters long').optional(),
    })
  )
  .refine((data: any) => data.userId !== undefined || data.email !== undefined, {
    message: 'Either userId or email is required',
  });

export const updateRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member']),
});
