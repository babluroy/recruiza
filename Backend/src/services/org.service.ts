import { eq, and, count, inArray } from 'drizzle-orm';
import { db, orgs, orgMembers } from '../db_schemas';

export interface CreateOrgInput {
  companyName: string;
  phone?: string;
  plan?: string;
}

export interface UpdateOrgInput {
  companyName?: string;
  phone?: string;
  plan?: string;
}

export const createOrg = async (input: CreateOrgInput, userId?: number) => {
  const [newOrg] = await db
    .insert(orgs)
    .values({
      companyName: input.companyName,
      phone: input.phone,
      plan: input.plan || 'enterprise',
    })
    .returning();

  if (userId) {
    await db.insert(orgMembers).values({
      userId,
      orgId: newOrg.id,
      role: 'owner',
    });
  }

  return newOrg;
};

export const getOrgCount = async (userId?: number): Promise<number> => {
  if (userId) {
    const [{ total }] = await db
      .select({ total: count() })
      .from(orgMembers)
      .where(and(eq(orgMembers.userId, userId), inArray(orgMembers.role, ['owner', 'admin'])));
    return total;
  }
  const [{ total }] = await db.select({ total: count() }).from(orgs);
  return total;
};

export const getAllOrgs = async (userId: number, role?: string) => {
  let isAdmin = role === 'admin' || role === 'owner';

  if (!isAdmin) {
    const adminMembership = await db
      .select({ id: orgMembers.id })
      .from(orgMembers)
      .where(
        and(
          eq(orgMembers.userId, userId),
          inArray(orgMembers.role, ['admin', 'owner'])
        )
      )
      .limit(1);

    isAdmin = adminMembership.length > 0;
  }

  const targetRoles = isAdmin ? ['admin', 'owner'] : ['member'];

  return await db
    .select({
      id: orgs.id,
      companyName: orgs.companyName,
      phone: orgs.phone,
      plan: orgs.plan,
      createdAt: orgs.createdAt,
      updatedAt: orgs.updatedAt,
      role: orgMembers.role,
    })
    .from(orgs)
    .innerJoin(orgMembers, eq(orgMembers.orgId, orgs.id))
    .where(
      and(
        eq(orgMembers.userId, userId),
        inArray(orgMembers.role, targetRoles)
      )
    );
};

export const getOrgById = async (id: number) => {
  const [org] = await db.select().from(orgs).where(eq(orgs.id, id)).limit(1);
  return org || null;
};

export const updateOrg = async (id: number, input: UpdateOrgInput) => {
  const [updatedOrg] = await db
    .update(orgs)
    .set({
      ...(input.companyName !== undefined && { companyName: input.companyName }),
      ...(input.phone !== undefined && { phone: input.phone }),
      ...(input.plan !== undefined && { plan: input.plan }),
    })
    .where(eq(orgs.id, id))
    .returning();
  return updatedOrg || null;
};

export const deleteOrg = async (id: number) => {
  const [deletedOrg] = await db.delete(orgs).where(eq(orgs.id, id)).returning();
  return deletedOrg || null;
};
