import { eq } from 'drizzle-orm';
import { db, profiles } from '../db_schemas';

export interface CreateProfileInput {
  userId: number;
  name: string;
  phone?: string;
}

export interface UpdateProfileInput {
  name?: string;
  phone?: string;
}

export const getProfileByUserId = async (userId: number) => {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.userId, userId))
    .limit(1);
  return profile || null;
};

export const getProfileById = async (id: number) => {
  const [profile] = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);
  return profile || null;
};

export const getAllProfiles = async () => {
  return await db.select().from(profiles);
};

export const upsertProfileByUserId = async (userId: number, input: { name: string; phone?: string }) => {
  const existingProfile = await getProfileByUserId(userId);

  if (existingProfile) {
    const [updatedProfile] = await db
      .update(profiles)
      .set({
        name: input.name,
        ...(input.phone !== undefined && { phone: input.phone }),
      })
      .where(eq(profiles.userId, userId))
      .returning();
    return updatedProfile;
  }

  const [newProfile] = await db
    .insert(profiles)
    .values({
      userId,
      name: input.name,
      phone: input.phone,
    })
    .returning();
  return newProfile;
};

export const updateProfileById = async (id: number, input: UpdateProfileInput) => {
  const [updatedProfile] = await db
    .update(profiles)
    .set({
      ...(input.name !== undefined && { name: input.name }),
      ...(input.phone !== undefined && { phone: input.phone }),
    })
    .where(eq(profiles.id, id))
    .returning();
  return updatedProfile || null;
};

export const deleteProfileById = async (id: number) => {
  const [deletedProfile] = await db
    .delete(profiles)
    .where(eq(profiles.id, id))
    .returning();
  return deletedProfile || null;
};
