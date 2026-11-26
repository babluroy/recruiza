import { eq, and } from 'drizzle-orm';
import { db, orgMembers, users, orgs } from '../db_schemas';

export interface AddOrgMemberInput {
  userId: number;
  orgId: number;
  role?: string;
}

export interface UpdateOrgMemberRoleInput {
  role: string;
}

// Add a user to an org (or update role if already a member)
export const addOrgMember = async (input: AddOrgMemberInput) => {
  const existing = await getOrgMember(input.userId, input.orgId);

  if (existing) {
    // If the user is already an owner or admin, do not downgrade their role to member
    if (existing.role === 'owner' || (existing.role === 'admin' && input.role === 'member')) {
      return existing;
    }
    // Update role if already a member
    const [updated] = await db
      .update(orgMembers)
      .set({ role: input.role || existing.role, updatedAt: new Date() })
      .where(
        and(
          eq(orgMembers.userId, input.userId),
          eq(orgMembers.orgId, input.orgId)
        )
      )
      .returning();
    return updated;
  }

  const [newMember] = await db
    .insert(orgMembers)
    .values({
      userId: input.userId,
      orgId: input.orgId,
      role: input.role || 'member',
    })
    .returning();

  return newMember;
};

// Check if a specific user is a member of a specific org
export const getOrgMember = async (userId: number, orgId: number) => {
  const [member] = await db
    .select()
    .from(orgMembers)
    .where(
      and(eq(orgMembers.userId, userId), eq(orgMembers.orgId, orgId))
    )
    .limit(1);
  return member || null;
};

// Get all members of an org (with user info joined)
export const getOrgMembers = async (orgId: number) => {
  return db
    .select({
      id: orgMembers.id,
      userId: orgMembers.userId,
      orgId: orgMembers.orgId,
      role: orgMembers.role,
      createdAt: orgMembers.createdAt,
      updatedAt: orgMembers.updatedAt,
      user: {
        id: users.id,
        email: users.email,
        avatarUrl: users.avatarUrl,
        authProvider: users.authProvider,
        emailVerified: users.emailVerified,
      },
    })
    .from(orgMembers)
    .innerJoin(users, eq(orgMembers.userId, users.id))
    .where(eq(orgMembers.orgId, orgId));
};

// Get all orgs a user belongs to (with org info joined)
export const getUserOrgs = async (userId: number) => {
  return db
    .select({
      id: orgMembers.id,
      role: orgMembers.role,
      createdAt: orgMembers.createdAt,
      org: {
        id: orgs.id,
        companyName: orgs.companyName,
        phone: orgs.phone,
        plan: orgs.plan,
        createdAt: orgs.createdAt,
      },
    })
    .from(orgMembers)
    .innerJoin(orgs, eq(orgMembers.orgId, orgs.id))
    .where(eq(orgMembers.userId, userId));
};

// Update a member's role
export const updateOrgMemberRole = async (
  userId: number,
  orgId: number,
  input: UpdateOrgMemberRoleInput
) => {
  const [updated] = await db
    .update(orgMembers)
    .set({ role: input.role, updatedAt: new Date() })
    .where(
      and(eq(orgMembers.userId, userId), eq(orgMembers.orgId, orgId))
    )
    .returning();
  return updated || null;
};

// Remove a user from an org
export const removeOrgMember = async (userId: number, orgId: number) => {
  const [removed] = await db
    .delete(orgMembers)
    .where(
      and(eq(orgMembers.userId, userId), eq(orgMembers.orgId, orgId))
    )
    .returning();
  return removed || null;
};

// Check if a user is an owner/admin of an org
export const isOrgAdmin = async (userId: number, orgId: number): Promise<boolean> => {
  const member = await getOrgMember(userId, orgId);
  return !!member && (member.role === 'owner' || member.role === 'admin' || member.role === 'hr');
};
