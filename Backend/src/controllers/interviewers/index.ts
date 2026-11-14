import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  createInterviewer as createInterviewerService,
  getAllInterviewers as getAllInterviewersService,
  getInterviewerById as getInterviewerByIdService,
  updateInterviewer as updateInterviewerService,
  updateInterviewerAvailability as updateInterviewerAvailabilityService,
  deleteInterviewer as deleteInterviewerService,
} from '../../services/interviewer.service';

const availabilitySlotSchema = z.union([
  z.object({
    startTime: z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid startTime'),
    endTime: z.string().refine((v) => !isNaN(new Date(v).getTime()), 'Invalid endTime'),
  }).refine((val) => new Date(val.endTime) > new Date(val.startTime), {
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

const normalizeRoles = (raw: unknown): unknown => {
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

const rolesArraySchema = z.preprocess(
  normalizeRoles,
  z
    .array(z.string().trim().min(1, 'Role name cannot be empty'))
    .min(1, 'At least one qualified role/position is required')
);

const createInterviewerBodyPreprocess = (body: any) => {
  if (!body || typeof body !== 'object') return body;
  const roles = body.roles ?? body.qualifiedRoles ?? body.positions;
  return {
    ...body,
    roles,
  };
};

const createInterviewerSchema = z.preprocess(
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

const updateInterviewerSchema = z.preprocess(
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

const updateAvailabilitySchema = z.object({
  availability: z.array(availabilitySlotSchema).nullable(),
});

export const createInterviewer = async (req: Request, res: Response) => {
  try {
    const parseResult = createInterviewerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const orgId = parseResult.data.orgId ?? req.user?.orgId ?? null;

    const interviewer = await createInterviewerService({
      ...parseResult.data,
      orgId,
    });

    return sendSuccess(res, 201, 'Interviewer created successfully', interviewer);
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      return sendError(res, 409, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to create interviewer', error);
  }
};

export const getAllInterviewers = async (req: Request, res: Response) => {
  try {
    const queryOrgId = req.query.orgId
      ? parseInt(req.query.orgId as string, 10)
      : req.user?.orgId ?? undefined;
    const orgId = queryOrgId !== undefined && !isNaN(queryOrgId) ? queryOrgId : undefined;

    const role = req.query.role as string | undefined;
    const search = req.query.search as string | undefined;
    const isActive =
      req.query.isActive !== undefined
        ? req.query.isActive === 'true'
        : undefined;

    const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
    const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;

    const result = await getAllInterviewersService({
      orgId,
      role,
      search,
      isActive,
      page: !isNaN(page) ? page : 1,
      limit: !isNaN(limit) ? limit : 20,
    });

    return sendSuccess(res, 200, 'Interviewers retrieved successfully', result);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interviewers', error);
  }
};

export const getInterviewerById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const interviewer = await getInterviewerByIdService(id);
    if (!interviewer) {
      return sendError(res, 404, 'Interviewer not found');
    }

    return sendSuccess(res, 200, 'Interviewer retrieved successfully', interviewer);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve interviewer', error);
  }
};

export const updateInterviewer = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const parseResult = updateInterviewerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const updated = await updateInterviewerService(id, parseResult.data);
    if (!updated) {
      return sendError(res, 404, 'Interviewer not found');
    }

    return sendSuccess(res, 200, 'Interviewer updated successfully', updated);
  } catch (error: any) {
    if (error.message?.includes('already exists')) {
      return sendError(res, 409, error.message);
    }
    return sendError(res, 500, error.message || 'Failed to update interviewer', error);
  }
};

export const updateInterviewerAvailability = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const parseResult = updateAvailabilitySchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const updated = await updateInterviewerAvailabilityService(id, parseResult.data.availability);
    if (!updated) {
      return sendError(res, 404, 'Interviewer not found');
    }

    return sendSuccess(res, 200, 'Interviewer availability updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update interviewer availability', error);
  }
};

export const deleteInterviewer = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid interviewer ID');
    }

    const deleted = await deleteInterviewerService(id);
    if (!deleted) {
      return sendError(res, 404, 'Interviewer not found');
    }

    return sendSuccess(res, 200, 'Interviewer deleted successfully', deleted);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete interviewer', error);
  }
};

