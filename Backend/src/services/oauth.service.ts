import axios from 'axios';
import crypto from 'crypto';
import { eq, and, gt } from 'drizzle-orm';
import { config } from '../config/env';
import { db, magicTokens } from '../db_schemas';

export interface OAuthUserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  emailVerified: boolean;
  provider: 'google' | 'outlook';
  accessToken?: string;
  refreshToken?: string;
  expiresIn?: number;
}

// ==========================================
// GOOGLE OAUTH SERVICE
// ==========================================

export const GOOGLE_AUTH_SCOPES = [
  'openid',
  'email',
  'profile',
].join(' ');

export const getGoogleAuthUrl = (state?: string, redirectUri?: string): string => {
  const params = new URLSearchParams({
    client_id: config.google.clientId,
    redirect_uri: redirectUri || config.google.redirectUri,
    response_type: 'code',
    scope: GOOGLE_AUTH_SCOPES,
    access_type: 'offline',
    prompt: 'consent',
  });
  if (state) {
    params.append('state', state);
  }
  return `https://accounts.google.com/o/oauth2/v2/auth?${params.toString()}`;
};

export const exchangeGoogleCode = async (
  code: string,
  redirectUri?: string
): Promise<{ accessToken: string; refreshToken?: string; expiresIn: number }> => {
  const tokenResponse = await axios.post('https://oauth2.googleapis.com/token', {
    code,
    client_id: config.google.clientId,
    client_secret: config.google.clientSecret,
    redirect_uri: redirectUri || config.google.redirectUri,
    grant_type: 'authorization_code',
  });

  return {
    accessToken: tokenResponse.data.access_token,
    refreshToken: tokenResponse.data.refresh_token,
    expiresIn: tokenResponse.data.expires_in || 3600,
  };
};

export const getGoogleUserFromCode = async (
  code: string,
  redirectUri?: string
): Promise<OAuthUserProfile> => {
  // 1. Exchange code for access token & refresh token
  const tokenData = await exchangeGoogleCode(code, redirectUri);

  // 2. Fetch user profile from Google UserInfo endpoint
  const userResponse = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
    headers: { Authorization: `Bearer ${tokenData.accessToken}` },
  });

  const userData = userResponse.data;

  return {
    id: userData.id,
    email: userData.email,
    name: userData.name || userData.email.split('@')[0],
    avatarUrl: userData.picture,
    emailVerified: userData.verified_email ?? true,
    provider: 'google',
    accessToken: tokenData.accessToken,
    refreshToken: tokenData.refreshToken,
    expiresIn: tokenData.expiresIn,
  };
};

export const verifyGoogleTokenOrUser = async (idTokenOrAccessToken: string): Promise<OAuthUserProfile> => {
  try {
    // Try verifying as ID token first
    const tokenInfoRes = await axios.get(`https://oauth2.googleapis.com/tokeninfo?id_token=${idTokenOrAccessToken}`);
    const data = tokenInfoRes.data;
    return {
      id: data.sub,
      email: data.email,
      name: data.name || data.email.split('@')[0],
      avatarUrl: data.picture,
      emailVerified: data.email_verified === 'true' || data.email_verified === true,
      provider: 'google',
    };
  } catch (_err) {
    // Fallback: try fetching userinfo with access_token
    const userRes = await axios.get('https://www.googleapis.com/oauth2/v2/userinfo', {
      headers: { Authorization: `Bearer ${idTokenOrAccessToken}` },
    });
    const userData = userRes.data;
    return {
      id: userData.id,
      email: userData.email,
      name: userData.name || userData.email.split('@')[0],
      avatarUrl: userData.picture,
      emailVerified: userData.verified_email ?? true,
      provider: 'google',
    };
  }
};

// ==========================================
// OUTLOOK / MICROSOFT OAUTH SERVICE
// ==========================================

export const OUTLOOK_AUTH_SCOPES = [
  'openid',
  'profile',
  'email',
  'offline_access',
  'User.Read',
].join(' ');

export const getOutlookAuthUrl = (state?: string, redirectUri?: string): string => {
  const params = new URLSearchParams({
    client_id: config.outlook.clientId,
    response_type: 'code',
    redirect_uri: redirectUri || config.outlook.redirectUri,
    response_mode: 'query',
    scope: OUTLOOK_AUTH_SCOPES,
  });
  if (state) {
    params.append('state', state);
  }
  return `https://login.microsoftonline.com/${config.outlook.tenantId}/oauth2/v2.0/authorize?${params.toString()}`;
};

export const exchangeOutlookCode = async (
  code: string,
  redirectUri?: string
): Promise<{ accessToken: string; refreshToken?: string; expiresIn: number }> => {
  const tokenUrl = `https://login.microsoftonline.com/${config.outlook.tenantId}/oauth2/v2.0/token`;

  const params = new URLSearchParams();
  params.append('client_id', config.outlook.clientId);
  params.append('client_secret', config.outlook.clientSecret);
  params.append('code', code);
  params.append('redirect_uri', redirectUri || config.outlook.redirectUri);
  params.append('grant_type', 'authorization_code');

  const tokenResponse = await axios.post(tokenUrl, params.toString(), {
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
  });

  return {
    accessToken: tokenResponse.data.access_token,
    refreshToken: tokenResponse.data.refresh_token,
    expiresIn: tokenResponse.data.expires_in || 3600,
  };
};

export const getOutlookUserFromCode = async (
  code: string,
  redirectUri?: string
): Promise<OAuthUserProfile> => {
  const tokenData = await exchangeOutlookCode(code, redirectUri);

  // Fetch Microsoft Graph Profile
  const profileResponse = await axios.get('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${tokenData.accessToken}` },
  });

  const profile = profileResponse.data;
  const email = profile.mail || profile.userPrincipalName;

  return {
    id: profile.id,
    email,
    name: profile.displayName || email.split('@')[0],
    emailVerified: true,
    provider: 'outlook',
    accessToken: tokenData.accessToken,
    refreshToken: tokenData.refreshToken,
    expiresIn: tokenData.expiresIn,
  };
};

export const verifyOutlookAccessToken = async (accessToken: string): Promise<OAuthUserProfile> => {
  const profileResponse = await axios.get('https://graph.microsoft.com/v1.0/me', {
    headers: { Authorization: `Bearer ${accessToken}` },
  });

  const profile = profileResponse.data;
  const email = profile.mail || profile.userPrincipalName;

  return {
    id: profile.id,
    email,
    name: profile.displayName || email.split('@')[0],
    emailVerified: true,
    provider: 'outlook',
  };
};

// ==========================================
// EMAIL ID OAUTH / MAGIC LINK SERVICE
// ==========================================

export const createMagicToken = async (email: string): Promise<{ token: string; expiresAt: Date }> => {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000); // 15 mins expiry

  await db.insert(magicTokens).values({
    email,
    token,
    expiresAt,
  });

  return { token, expiresAt };
};

export const verifyMagicToken = async (email: string, token: string): Promise<boolean> => {
  const records = await db
    .select()
    .from(magicTokens)
    .where(
      and(
        eq(magicTokens.email, email),
        eq(magicTokens.token, token),
        gt(magicTokens.expiresAt, new Date())
      )
    )
    .limit(1);

  if (records.length === 0) {
    return false;
  }

  // Delete used token
  await db.delete(magicTokens).where(eq(magicTokens.id, records[0].id));

  return true;
};
