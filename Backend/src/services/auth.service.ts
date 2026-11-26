import bcrypt from 'bcryptjs';
import { eq, sql, asc } from 'drizzle-orm';
import { db, users, orgs, orgMembers, interviewers } from '../db_schemas';
import { AuthUser, AuthTokenPayload } from '../types';
import { generateToken } from '../utils/jwt';
import { OAuthUserProfile } from './oauth.service';
import { addOrgMember, getOrgMember } from './orgMember.service';

export interface AuthResponseData {
  user: AuthUser;
  token: string;
}

export const findUserByEmail = async (email: string) => {
  const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
  return result[0] || null;
};

export const findUserById = async (id: number) => {
  const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return result[0] || null;
};

export const createDefaultOrg = async (companyName: string = 'My Organization'): Promise<number> => {
  const [newOrg] = await db
    .insert(orgs)
    .values({
      companyName,
      plan: 'enterprise',
    })
    .returning();
  return newOrg.id;
};

export const formatUserResponse = (user: typeof users.$inferSelect): AuthUser => {
  return {
    id: user.id,
    email: user.email,
    avatarUrl: user.avatarUrl,
    authProvider: user.authProvider,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
};


export const getUserOrgRole = async (userId: number) => {
  const result = await db
    .select()
    .from(orgMembers)
    .where(eq(orgMembers.userId, userId))
    .orderBy(
      sql`CASE 
        WHEN ${orgMembers.role} = 'owner' THEN 1 
        WHEN ${orgMembers.role} = 'admin' THEN 2 
        ELSE 3 
      END`,
      asc(orgMembers.id)
    )
    .limit(1);
  return result[0] || null;
};

export const linkInterviewerAndEnsureOrg = async (user: typeof users.$inferSelect): Promise<void> => {
  try {
    const normalizedEmail = user.email.toLowerCase();
    const matchingInterviewers = await db
      .select()
      .from(interviewers)
      .where(eq(interviewers.email, normalizedEmail));

    for (const intr of matchingInterviewers) {
      if (!intr.userId) {
        await db
          .update(interviewers)
          .set({ userId: user.id, updatedAt: new Date() })
          .where(eq(interviewers.id, intr.id));
      }
      if (intr.orgId) {
        const existingMember = await getOrgMember(user.id, intr.orgId);
        if (!existingMember) {
          await addOrgMember({
            userId: user.id,
            orgId: intr.orgId,
            role: 'member',
          });
        }
      }
    }
  } catch (_err) {
    // Non-blocking
  }
};

const createTokenForUser = async (user: typeof users.$inferSelect): Promise<string> => {
  const orgMember = await getUserOrgRole(user.id);
  const payload: AuthTokenPayload = {
    userId: user.id,
    email: user.email,
    authProvider: user.authProvider,
    role: orgMember?.role,
    orgId: orgMember?.orgId || null,
  };
  return generateToken(payload);
};

export const registerUserWithPassword = async (
  email: string,
  password: string,
): Promise<AuthResponseData> => {
  const existingUser = await findUserByEmail(email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const passwordHash = await bcrypt.hash(password, 10);

  const [newUser] = await db
    .insert(users)
    .values({
      email: email.toLowerCase(),
      passwordHash,
      authProvider: 'local',
      emailVerified: false,
    })
    .returning();

  // Link any pre-existing interviewer profile and assign org membership
  await linkInterviewerAndEnsureOrg(newUser);

  // Ensure user has at least one organization membership
  const existingMembership = await getUserOrgRole(newUser.id);
  if (!existingMembership) {
    const defaultOrgName = `${email.toLowerCase().split('@')[0]}'s Workspace`;
    const defaultOrgId = await createDefaultOrg(defaultOrgName);
    await addOrgMember({
      userId: newUser.id,
      orgId: defaultOrgId,
      role: 'owner',
    });
  }

  const token = await createTokenForUser(newUser);

  return {
    user: formatUserResponse(newUser),
    token,
  };
};

export const loginUserWithPassword = async (
  email: string,
  password: string
): Promise<AuthResponseData> => {
  const user = await findUserByEmail(email.toLowerCase());

  if (!user) {
    throw new Error('Invalid email or password');
  }

  if (!user.passwordHash) {
    throw new Error(`This account was registered using OAuth (${user.authProvider}). Please sign in with ${user.authProvider}.`);
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new Error('Invalid email or password');
  }

  // Ensure interviewer profile & org membership link is synced
  await linkInterviewerAndEnsureOrg(user);

  const token = await createTokenForUser(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

export const upsertOAuthUser = async (profile: OAuthUserProfile): Promise<AuthResponseData> => {
  const normalizedEmail = profile.email.toLowerCase();
  const existingUser = await findUserByEmail(normalizedEmail);

  let user: typeof users.$inferSelect;
  const tokenExpiresAt = profile.expiresIn
    ? new Date(Date.now() + profile.expiresIn * 1000)
    : new Date(Date.now() + 3600 * 1000);

  if (existingUser) {
    // Update existing user with OAuth info and tokens
    const updateData: Partial<typeof users.$inferInsert> = {
      emailVerified: true,
      updatedAt: new Date(),
    };

    if (profile.avatarUrl && !existingUser.avatarUrl) {
      updateData.avatarUrl = profile.avatarUrl;
    }

    if (profile.provider === 'google') {
      if (!existingUser.googleId) updateData.googleId = profile.id;
      if (profile.accessToken) updateData.googleAccessToken = profile.accessToken;
      if (profile.refreshToken) updateData.googleRefreshToken = profile.refreshToken;
      if (profile.accessToken) updateData.googleTokenExpiresAt = tokenExpiresAt;
    } else if (profile.provider === 'outlook') {
      if (!existingUser.outlookId) updateData.outlookId = profile.id;
      if (profile.accessToken) updateData.outlookAccessToken = profile.accessToken;
      if (profile.refreshToken) updateData.outlookRefreshToken = profile.refreshToken;
      if (profile.accessToken) updateData.outlookTokenExpiresAt = tokenExpiresAt;
    }

    const [updated] = await db
      .update(users)
      .set(updateData)
      .where(eq(users.id, existingUser.id))
      .returning();

    user = updated;
  } else {
    // Insert new OAuth user
    const insertData: typeof users.$inferInsert = {
      email: normalizedEmail,
      avatarUrl: profile.avatarUrl || null,
      authProvider: profile.provider,
      googleId: profile.provider === 'google' ? profile.id : null,
      outlookId: profile.provider === 'outlook' ? profile.id : null,
      emailVerified: true,
      googleAccessToken: profile.provider === 'google' ? profile.accessToken || null : null,
      googleRefreshToken: profile.provider === 'google' ? profile.refreshToken || null : null,
      googleTokenExpiresAt: profile.provider === 'google' && profile.accessToken ? tokenExpiresAt : null,
      outlookAccessToken: profile.provider === 'outlook' ? profile.accessToken || null : null,
      outlookRefreshToken: profile.provider === 'outlook' ? profile.refreshToken || null : null,
      outlookTokenExpiresAt: profile.provider === 'outlook' && profile.accessToken ? tokenExpiresAt : null,
    };

    const [newUser] = await db.insert(users).values(insertData).returning();
    user = newUser;
  }

  // Link user account to interviewer profile if exists and ensure org membership
  await linkInterviewerAndEnsureOrg(user);

  // Ensure user has at least one organization membership
  const existingMembership = await getUserOrgRole(user.id);
  if (!existingMembership) {
    const defaultOrgName = profile.name
      ? `${profile.name}'s Workspace`
      : `${normalizedEmail.split('@')[0]}'s Workspace`;
    const defaultOrgId = await createDefaultOrg(defaultOrgName);
    await addOrgMember({
      userId: user.id,
      orgId: defaultOrgId,
      role: 'owner',
    });
  }

  const token = await createTokenForUser(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

export const loginOrRegisterWithEmailId = async (email: string): Promise<AuthResponseData> => {
  const normalizedEmail = email.toLowerCase();
  const existingUser = await findUserByEmail(normalizedEmail);

  let user: typeof users.$inferSelect;

  if (existingUser) {
    // Mark email verified and return user
    const [updated] = await db
      .update(users)
      .set({
        emailVerified: true,
        updatedAt: new Date(),
      })
      .where(eq(users.id, existingUser.id))
      .returning();

    user = updated;
  } else {
    // Create user via email id oauth
    const [newUser] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        authProvider: 'email_id',
        emailVerified: true,
      })
      .returning();

    user = newUser;
  }

  // Link user account to interviewer profile if exists and ensure org membership
  await linkInterviewerAndEnsureOrg(user);

  // Ensure user has at least one organization membership
  const existingMembership = await getUserOrgRole(user.id);
  if (!existingMembership) {
    const defaultOrgName = `${normalizedEmail.split('@')[0]}'s Workspace`;
    const defaultOrgId = await createDefaultOrg(defaultOrgName);
    await addOrgMember({
      userId: user.id,
      orgId: defaultOrgId,
      role: 'owner',
    });
  }

  const token = await createTokenForUser(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

export interface RegisterWithOrgInput {
  email: string;
  password: string;
  companyName: string;
  phone?: string;
  plan?: string;
}

export interface RegisterWithOrgResponse extends AuthResponseData {
  org: { id: number; companyName: string; plan: string | null };
}

export const registerWithOrg = async (
  input: RegisterWithOrgInput
): Promise<RegisterWithOrgResponse> => {
  const existingUser = await findUserByEmail(input.email);
  if (existingUser) {
    throw new Error('User with this email already exists');
  }

  const passwordHash = await bcrypt.hash(input.password, 10);

  // 1. Create the user
  const [newUser] = await db
    .insert(users)
    .values({
      email: input.email.toLowerCase(),
      passwordHash,
      authProvider: 'local',
      emailVerified: false,
    })
    .returning();

  // 2. Create the org
  const [newOrg] = await db
    .insert(orgs)
    .values({
      companyName: input.companyName,
      phone: input.phone,
      plan: input.plan || 'enterprise',
    })
    .returning();

  // 3. Link user to org as owner
  await addOrgMember({
    userId: newUser.id,
    orgId: newOrg.id,
    role: 'owner',
  });

  const token = await createTokenForUser(newUser);

  return {
    user: formatUserResponse(newUser),
    token,
    org: {
      id: newOrg.id,
      companyName: newOrg.companyName,
      plan: newOrg.plan,
    },
  };
};
