import { Request, Response } from 'express';
import { z } from 'zod';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  registerUserWithPassword,
  loginUserWithPassword,
  upsertOAuthUser,
  loginOrRegisterWithEmailId,
  findUserById,
  formatUserResponse,
  registerWithOrg,
} from '../../services/auth.service';
import {
  getGoogleAuthUrl,
  getGoogleUserFromCode,
  verifyGoogleTokenOrUser,
  getOutlookAuthUrl,
  getOutlookUserFromCode,
  verifyOutlookAccessToken,
  createMagicToken,
  verifyMagicToken,
} from '../../services/oauth.service';
import { config } from '../../config/env';

// ==========================================
// ZOD VALIDATION SCHEMAS
// ==========================================

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

const googleTokenSchema = z.object({
  idToken: z.string().optional(),
  accessToken: z.string().optional(),
}).refine(data => data.idToken || data.accessToken, {
  message: 'Either idToken or accessToken must be provided',
});

const outlookTokenSchema = z.object({
  accessToken: z.string().min(1, 'accessToken is required'),
});

const magicLinkSendSchema = z.object({
  email: z.string().email('Invalid email address'),
});

const magicLinkVerifySchema = z.object({
  email: z.string().email('Invalid email address'),
  token: z.string().min(1, 'Token is required'),
});

// ==========================================
// EMAIL & PASSWORD CONTROLLERS
// ==========================================

export const register = async (req: Request, res: Response) => {
  try {
    const parseResult = registerSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const { email, password } = parseResult.data;
    const result = await registerUserWithPassword(email, password);

    return sendSuccess(res, 201, 'User registered successfully with email/password', result);
  } catch (error: any) {
    return sendError(res, 400, error.message || 'Failed to register user', error);
  }
};

// ==========================================
// REGISTER WITH ORG (COMBINED ONBOARDING)
// ==========================================

const registerWithOrgSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  companyName: z.string().min(1, 'Company name is required'),
  phone: z.string().optional(),
  plan: z.string().optional(),
});

export const registerWithOrgController = async (req: Request, res: Response) => {
  try {
    const parseResult = registerWithOrgSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const result = await registerWithOrg(parseResult.data);
    return sendSuccess(res, 201, 'Account and organization created successfully', result);
  } catch (error: any) {
    return sendError(res, 400, error.message || 'Failed to register with organization', error);
  }
};



export const login = async (req: Request, res: Response) => {
  try {
    const parseResult = loginSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const { email, password } = parseResult.data;
    const result = await loginUserWithPassword(email, password);

    return sendSuccess(res, 200, 'Login successful', result);
  } catch (error: any) {
    return sendError(res, 401, error.message || 'Authentication failed', error);
  }
};

// ==========================================
// GOOGLE OAUTH CONTROLLERS
// ==========================================

export const getGoogleUrl = async (_req: Request, res: Response) => {
  try {
    const url = getGoogleAuthUrl();
    return sendSuccess(res, 200, 'Google OAuth URL generated successfully', { url });
  } catch (error: any) {
    return sendError(res, 500, 'Failed to generate Google OAuth URL', error);
  }
};

export const googleCallback = async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;
    if (!code) {
      return sendError(res, 400, 'Authorization code is missing');
    }

    const googleProfile = await getGoogleUserFromCode(code);
    const authData = await upsertOAuthUser(googleProfile);

    // If client requested JSON response or standard OAuth redirect
    if (req.headers.accept?.includes('text/html') || req.query.redirect === 'true') {
      const redirectUrl = `${config.frontendUrl}/oauth/callback?token=${authData.token}&provider=google`;
      return res.redirect(redirectUrl);
    }

    return sendSuccess(res, 200, 'Google OAuth signup/login successful', authData);
  } catch (error: any) {
    return sendError(res, 400, 'Google OAuth authentication failed', error.response?.data || error.message);
  }
};

export const googleTokenAuth = async (req: Request, res: Response) => {
  try {
    const parseResult = googleTokenSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const token = parseResult.data.idToken || parseResult.data.accessToken!;
    const googleProfile = await verifyGoogleTokenOrUser(token);
    const authData = await upsertOAuthUser(googleProfile);

    return sendSuccess(res, 200, 'Google OAuth authentication successful', authData);
  } catch (error: any) {
    return sendError(res, 400, 'Google token verification failed', error.response?.data || error.message);
  }
};

// ==========================================
// OUTLOOK / MICROSOFT OAUTH CONTROLLERS
// ==========================================

export const getOutlookUrl = async (_req: Request, res: Response) => {
  try {
    const url = getOutlookAuthUrl();
    return sendSuccess(res, 200, 'Outlook OAuth URL generated successfully', { url });
  } catch (error: any) {
    return sendError(res, 500, 'Failed to generate Outlook OAuth URL', error);
  }
};

export const outlookCallback = async (req: Request, res: Response) => {
  try {
    const code = req.query.code as string;
    if (!code) {
      return sendError(res, 400, 'Authorization code is missing');
    }

    const outlookProfile = await getOutlookUserFromCode(code);
    const authData = await upsertOAuthUser(outlookProfile);

    if (req.headers.accept?.includes('text/html') || req.query.redirect === 'true') {
      const redirectUrl = `${config.frontendUrl}/oauth/callback?token=${authData.token}&provider=outlook`;
      return res.redirect(redirectUrl);
    }

    return sendSuccess(res, 200, 'Outlook OAuth signup/login successful', authData);
  } catch (error: any) {
    return sendError(res, 400, 'Outlook OAuth authentication failed', error.response?.data || error.message);
  }
};

export const outlookTokenAuth = async (req: Request, res: Response) => {
  try {
    const parseResult = outlookTokenSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const outlookProfile = await verifyOutlookAccessToken(parseResult.data.accessToken);
    const authData = await upsertOAuthUser(outlookProfile);

    return sendSuccess(res, 200, 'Outlook OAuth authentication successful', authData);
  } catch (error: any) {
    return sendError(res, 400, 'Outlook token verification failed', error.response?.data || error.message);
  }
};

// ==========================================
// EMAIL ID OAUTH (MAGIC LINK / PASSWORDLESS)
// ==========================================

export const sendMagicLink = async (req: Request, res: Response) => {
  try {
    const parseResult = magicLinkSendSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const { email } = parseResult.data;
    const { token, expiresAt } = await createMagicToken(email);

    const verificationLink = `${config.frontendUrl}/auth/verify-magic-link?email=${encodeURIComponent(email)}&token=${token}`;

    return sendSuccess(res, 200, 'Magic link / OAuth token generated for Email ID', {
      email,
      token,
      verificationLink,
      expiresAt,
    });
  } catch (error: any) {
    return sendError(res, 500, 'Failed to generate magic link', error.message);
  }
};

export const verifyMagicLinkController = async (req: Request, res: Response) => {
  try {
    const bodyOrQuery = {
      email: (req.body.email || req.query.email) as string,
      token: (req.body.token || req.query.token) as string,
    };

    const parseResult = magicLinkVerifySchema.safeParse(bodyOrQuery);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const { email, token } = parseResult.data;
    const isValid = await verifyMagicToken(email, token);

    if (!isValid) {
      return sendError(res, 400, 'Invalid or expired magic token');
    }

    const authData = await loginOrRegisterWithEmailId(email);

    return sendSuccess(res, 200, 'Email ID OAuth authentication successful', authData);
  } catch (error: any) {
    return sendError(res, 500, 'Magic link verification failed', error.message);
  }
};

// ==========================================
// USER PROFILE / ME
// ==========================================

export const getMe = async (req: Request, res: Response) => {
  try {
    if (!req.user?.userId) {
      return sendError(res, 401, 'Unauthorized');
    }

    const user = await findUserById(req.user.userId);
    if (!user) {
      return sendError(res, 440, 'User not found');
    }

    return sendSuccess(res, 200, 'User profile fetched successfully', {
      user: formatUserResponse(user),
    });
  } catch (error: any) {
    return sendError(res, 500, 'Failed to fetch user profile', error.message);
  }
};
