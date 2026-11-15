import { z } from 'zod';
import { availabilitySlotSchema, rolesArraySchema } from './shared.validations';

const createInterviewerBodyPreprocess = (body: any) => {
  if (!body || typeof body !== 'object') return body;
  const roles = body.roles ?? body.qualifiedRoles ?? body.positions;
  return {
    ...body,
    roles,
  };
};

export const createInterviewerSchema = z.preprocess(
  createInterviewerBodyPreprocess,
  z.object({
    orgId: z.coerce.number().int().positive().optional().nullable(),
    name: z.string().trim().min(1, 'Interviewer name is required'),
    email: z.string().trim().email('Valid email address is required'),
    roles: rolesArraySchema,
    availability: z.array(availabilitySlotSchema).nullable().optional(),
    isActive: z.boolean().optional().default(true),
  })
);

export const updateInterviewerSchema = z.preprocess(
  (body: any) => {
    if (!body || typeof body !== 'object') return body;
    const roles = body.roles ?? body.qualifiedRoles ?? body.positions;
    const copy = { ...body };
    if (roles !== undefined) copy.roles = roles;
    return copy;
  },
  z.object({
    name: z.string().trim().min(1).optional(),
    email: z.string().trim().email().optional(),
    roles: rolesArraySchema.optional(),
    availability: z.array(availabilitySlotSchema).nullable().optional(),
    isActive: z.boolean().optional(),
  })
);

export const updateAvailabilitySchema = z.object({
  availability: z.array(availabilitySlotSchema).nullable(),
});
