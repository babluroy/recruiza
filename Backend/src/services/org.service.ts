import { eq, count } from 'drizzle-orm';
import { db, orgs } from '../db_schemas';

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

export const createOrg = async (input: CreateOrgInput) => {
  const [newOrg] = await db
    .insert(orgs)
    .values({
      companyName: input.companyName,
      phone: input.phone,
      plan: input.plan || 'free',
    })
    .returning();
  return newOrg;
};

export const getOrgCount = async (): Promise<number> => {
  const [{ total }] = await db.select({ total: count() }).from(orgs);
  return total;
};

export const getAllOrgs = async (userId: number) => {
  // TODO:
  return await db.select().from(orgs);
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
