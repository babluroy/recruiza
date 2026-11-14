import bcrypt from 'bcryptjs';
import { eq } from 'drizzle-orm';
import { db, users, orgs, orgMembers, interviewers } from '../db_schemas';
import { AuthUser, AuthTokenPayload } from '../types';
import { generateToken } from '../utils/jwt';
import { OAuthUserProfile } from './oauth.service';
import { addOrgMember } from './orgMember.service';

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
      plan: 'free',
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
  const result = await db.select().from(orgMembers).where(eq(orgMembers.userId, userId)).limit(1);
  return result[0] || null;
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

// ==========================================
// EMAIL & PASSWORD SIGNUP & LOGIN
// ==========================================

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

  const token = await createTokenForUser(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

// ==========================================
// OAUTH USER UPSERT (GOOGLE / OUTLOOK)
// ==========================================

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

  // Link user account to interviewer profile if exists
  try {
    await db
      .update(interviewers)
      .set({
        userId: user.id,
        updatedAt: new Date(),
      })
      .where(eq(interviewers.email, normalizedEmail));
  } catch (_err) {
    // Non-blocking
  }

  const token = await createTokenForUser(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

// ==========================================
// EMAIL ID OAUTH (MAGIC LINK / EMAIL LOGIN)
// ==========================================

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

  const token = await createTokenForUser(user);

  return {
    user: formatUserResponse(user),
    token,
  };
};

// ==========================================
// REGISTER WITH ORG (COMBINED ONBOARDING)
// ==========================================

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
      plan: input.plan || 'free',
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
