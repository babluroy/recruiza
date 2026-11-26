import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { eq, and, or } from 'drizzle-orm';
import { db, users, orgMembers, orgs } from '../../db_schemas';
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
import { findUserByEmail, findUserById, linkInterviewerAndEnsureOrg } from '../../services/auth.service';
import { sendTeamMemberInvitationEmail } from '../../services/email.service';
import { config } from '../../config/env';
import { addMemberSchema, updateRoleSchema } from '../../validations/orgMember.validations';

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

    const canManage = await isOrgAdmin(requestingUserId, orgId);
    if (!canManage) {
      return sendError(res, 403, 'Forbidden: Only org admins or owners can add members');
    }

    const parseResult = addMemberSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    let rawPasswordForEmail: string | undefined = undefined;
    let targetUserId = parseResult.data.userId;
    if (targetUserId) {
      const existingUserById = await findUserById(targetUserId);
      if (!existingUserById) {
        return sendError(res, 404, `User with ID ${targetUserId} not found`);
      }
    } else if (parseResult.data.email) {
      const normalizedEmail = parseResult.data.email.toLowerCase().trim();
      const existingUser = await findUserByEmail(normalizedEmail);
      if (!existingUser) {
        // Register user automatically if not already registered
        const rawPassword = parseResult.data.password?.trim() || 'Password123!';
        rawPasswordForEmail = rawPassword;
        const passwordHash = await bcrypt.hash(rawPassword, 10);
        const [newUser] = await db
          .insert(users)
          .values({
            email: normalizedEmail,
            passwordHash,
            authProvider: 'local',
            emailVerified: false,
          })
          .returning();

        await linkInterviewerAndEnsureOrg(newUser);
        targetUserId = newUser.id;
      } else {
        if (!existingUser.passwordHash && parseResult.data.password?.trim()) {
          rawPasswordForEmail = parseResult.data.password.trim();
          const passwordHash = await bcrypt.hash(rawPasswordForEmail, 10);
          await db
            .update(users)
            .set({ passwordHash, updatedAt: new Date() })
            .where(eq(users.id, existingUser.id));
        } else if (parseResult.data.password?.trim()) {
          rawPasswordForEmail = parseResult.data.password.trim();
          const passwordHash = await bcrypt.hash(rawPasswordForEmail, 10);
          await db
            .update(users)
            .set({ passwordHash, updatedAt: new Date() })
            .where(eq(users.id, existingUser.id));
        }
        targetUserId = existingUser.id;
      }
    }

    if (!targetUserId) {
      return sendError(res, 400, 'Either userId or email is required');
    }

    const member = await addOrgMemberService({
      userId: targetUserId,
      orgId,
      role: parseResult.data.role,
    });

    // Fetch org details for the invitation email
    const [targetOrg] = await db
      .select({ id: orgs.id, companyName: orgs.companyName })
      .from(orgs)
      .where(eq(orgs.id, orgId))
      .limit(1);

    const orgName = targetOrg?.companyName || 'Workspace';
    const inviterEmail = req.user?.email;

    // Send invitation email with credentials and login link
    let recipientEmail = parseResult.data.email?.toLowerCase().trim();
    if (!recipientEmail && targetUserId) {
      const userRecord = await findUserById(targetUserId);
      recipientEmail = userRecord?.email;
    }

    if (recipientEmail) {
      sendTeamMemberInvitationEmail({
        toEmail: recipientEmail,
        orgName,
        role: parseResult.data.role || 'member',
        inviterEmail,
        password: rawPasswordForEmail,
        loginUrl: `${config.frontendUrl}/login`,
      }).catch((emailErr) => {
        console.error('[OrgMemberController] Failed to send team member invitation email:', emailErr);
      });
    }

    return sendSuccess(res, 201, 'Member added to organization successfully', member);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to add org member', error);
  }
};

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

    // Resolve member by userId or member id
    const [existingMember] = await db
      .select()
      .from(orgMembers)
      .where(
        and(
          or(eq(orgMembers.userId, targetUserId), eq(orgMembers.id, targetUserId)),
          eq(orgMembers.orgId, orgId)
        )
      )
      .limit(1);

    if (!existingMember) {
      return sendError(res, 404, 'Member not found in this organization');
    }

    const resolvedUserId = existingMember.userId;
    const updated = await updateOrgMemberRoleService(resolvedUserId, orgId, parseResult.data);
    if (!updated) {
      return sendError(res, 404, 'Member not found in this organization');
    }

    return sendSuccess(res, 200, 'Member role updated successfully', updated);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to update member role', error);
  }
};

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

    // Resolve member by userId or member id
    const [existingMember] = await db
      .select()
      .from(orgMembers)
      .where(
        and(
          or(eq(orgMembers.userId, targetUserId), eq(orgMembers.id, targetUserId)),
          eq(orgMembers.orgId, orgId)
        )
      )
      .limit(1);

    if (!existingMember) {
      return sendError(res, 404, 'Member not found in this organization');
    }

    const resolvedUserId = existingMember.userId;

    // Allow self-removal (leaving an org) OR admin/owner removal
    const isSelf = requestingUserId === resolvedUserId;
    if (!isSelf) {
      const canManage = await isOrgAdmin(requestingUserId, orgId);
      if (!canManage) {
        return sendError(res, 403, 'Forbidden: Only org admins/owners can remove members');
      }
    }

    const removed = await removeOrgMemberService(resolvedUserId, orgId);
    if (!removed) {
      return sendError(res, 404, 'Member not found in this organization');
    }

    return sendSuccess(res, 200, isSelf ? 'You have left the organization' : 'Member removed successfully', removed);
  } catch (error: any) {
    return sendError(res, 500, error.message || 'Failed to remove org member', error);
  }
};
