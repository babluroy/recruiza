import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  addOrgMember as addOrgMemberService,
  getOrgMembers as getOrgMembersService,
  getUserOrgs as getUserOrgsService,
  updateOrgMemberRole as updateOrgMemberRoleService,
  removeOrgMember as removeOrgMemberService,
  getOrgMember,
  isOrgAdmin,
} from '../../services/orgMember.service';

// ==========================================
// ZOD SCHEMAS
// ==========================================

const addMemberSchema = z.object({
  userId: z.number(),
  role: z.enum(['owner', 'admin', 'member']).optional().default('member'),
});

const updateRoleSchema = z.object({
  role: z.enum(['owner', 'admin', 'member']),
});

// ==========================================
// GET /org-members/:orgId/members
// List all members of an org
// ==========================================

export const getOrgMembers = async (req: Request, res: Response) => {
  try {
    const orgId = parseInt(req.params.orgId as string, 10);
    if (isNaN(orgId)) {
      return sendError(res, 400, 'Invalid organization ID');
    }

    const requestingUserId = req.user?.userId;
    if (!requestingUserId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const membership = await getOrgMember(requestingUserId, orgId);
    if (!membership) {
      return sendError(res, 403, 'Forbidden: You do not belong to this organization');
    }

    const members = await getOrgMembersService(orgId);
    return sendSuccess(res, 200, 'Organization members retrieved successfully', members);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve org members', error);
  }
};

// ==========================================
// GET /org-members/my-orgs
// Get all orgs the authenticated user belongs to
// ==========================================

export const getMyOrgs = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const orgs = await getUserOrgsService(userId);
    return sendSuccess(res, 200, 'User organizations retrieved successfully', orgs);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to retrieve user organizations', error);
  }
};

// ==========================================
// POST /org-members/:orgId/members
// Add a member to an org (admin/owner only)
// ==========================================

export const addOrgMember = async (req: Request, res: Response) => {
  try {
    const orgId = parseInt(req.params.orgId as string, 10);
    if (isNaN(orgId)) {
      return sendError(res, 400, 'Invalid organization ID');
    }

    const requestingUserId = req.user?.userId;
    if (!requestingUserId) {
      return sendError(res, 401, 'Unauthorized');
    }

    // Only admins/owners can add members
    const canManage = await isOrgAdmin(requestingUserId, orgId);
    if (!canManage) {
      return sendError(res, 403, 'Forbidden: Only org admins or owners can add members');
    }

    const parseResult = addMemberSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const member = await addOrgMemberService({
      userId: parseResult.data.userId,
      orgId,
      role: parseResult.data.role,
    });

    return sendSuccess(res, 201, 'Member added to organization successfully', member);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to add org member', error);
  }
};

// ==========================================
// PATCH /org-members/:orgId/members/:userId
// Update a member's role (admin/owner only)
// ==========================================

export const updateOrgMemberRole = async (req: Request, res: Response) => {
  try {
    const orgId = parseInt(req.params.orgId as string, 10);
    const targetUserId = parseInt(req.params.userId as string, 10);

    if (isNaN(orgId) || isNaN(targetUserId)) {
      return sendError(res, 400, 'Invalid organization or user ID');
    }

    const requestingUserId = req.user?.userId;
    if (!requestingUserId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const canManage = await isOrgAdmin(requestingUserId, orgId);
    if (!canManage) {
      return sendError(res, 403, 'Forbidden: Only org admins or owners can update member roles');
    }

    const parseResult = updateRoleSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const updated = await updateOrgMemberRoleService(targetUserId, orgId, parseResult.data);
    if (!updated) {
      return sendError(res, 404, 'Member not found in this organization');
    }

    return sendSuccess(res, 200, 'Member role updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update member role', error);
  }
};

// ==========================================
// DELETE /org-members/:orgId/members/:userId
// Remove a member from an org (admin/owner only, or self-leave)
// ==========================================

export const removeOrgMember = async (req: Request, res: Response) => {
  try {
    const orgId = parseInt(req.params.orgId as string, 10);
    const targetUserId = parseInt(req.params.userId as string, 10);

    if (isNaN(orgId) || isNaN(targetUserId)) {
      return sendError(res, 400, 'Invalid organization or user ID');
    }

    const requestingUserId = req.user?.userId;
    if (!requestingUserId) {
      return sendError(res, 401, 'Unauthorized');
    }

    // Allow self-removal (leaving an org) OR admin/owner removal
    const isSelf = requestingUserId === targetUserId;
    if (!isSelf) {
      const canManage = await isOrgAdmin(requestingUserId, orgId);
      if (!canManage) {
        return sendError(res, 403, 'Forbidden: Only org admins/owners can remove members');
      }
    }

    const removed = await removeOrgMemberService(targetUserId, orgId);
    if (!removed) {
      return sendError(res, 404, 'Member not found in this organization');
    }

    return sendSuccess(res, 200, isSelf ? 'You have left the organization' : 'Member removed successfully', removed);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to remove org member', error);
  }
};
