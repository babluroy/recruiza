import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  getProfileByUserId as getProfileByUserIdService,
  getProfileById as getProfileByIdService,
  getAllProfiles as getAllProfilesService,
  upsertProfileByUserId as upsertProfileByUserIdService,
  updateProfileById as updateProfileByIdService,
  deleteProfileById as deleteProfileByIdService,
} from '../../services/profile.service';

const upsertProfileSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  phone: z.string().optional(),
});

const updateProfileSchema = z.object({
  name: z.string().min(1).optional(),
  phone: z.string().optional(),
});

export const getMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const profile = await getProfileByUserIdService(userId);
    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Profile retrieved successfully', profile);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve profile', error);
  }
};

export const upsertMyProfile = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const parseResult = upsertProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const profile = await upsertProfileByUserIdService(userId, parseResult.data);
    return sendSuccess(res, 200, 'Profile saved successfully', profile);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to save profile', error);
  }
};

export const getAllProfiles = async (_req: Request, res: Response) => {
  try {
    const profilesList = await getAllProfilesService();
    return sendSuccess(res, 200, 'Profiles retrieved successfully', profilesList);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve profiles', error);
  }
};

export const getProfileById = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid profile ID');
    }

    const profile = await getProfileByIdService(id);
    if (!profile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Profile retrieved successfully', profile);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve profile', error);
  }
};

export const updateProfile = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid profile ID');
    }

    const parseResult = updateProfileSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const updatedProfile = await updateProfileByIdService(id, parseResult.data);
    if (!updatedProfile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Profile updated successfully', updatedProfile);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update profile', error);
  }
};

export const deleteProfile = async (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    if (isNaN(id)) {
      return sendError(res, 400, 'Invalid profile ID');
    }

    const deletedProfile = await deleteProfileByIdService(id);
    if (!deletedProfile) {
      return sendError(res, 404, 'Profile not found');
    }

    return sendSuccess(res, 200, 'Profile deleted successfully', deletedProfile);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to delete profile', error);
  }
};
