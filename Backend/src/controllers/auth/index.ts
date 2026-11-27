import { Request, Response } from 'express';
import { sendSuccess, sendError } from '../../utils/responseHandler';
import {
  registerUserWithPassword,
  loginUserWithPassword,
  upsertOAuthUser,
  loginOrRegisterWithEmailId,
  findUserById,
  findUserByEmail,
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
import {
  registerSchema,
  loginSchema,
  googleTokenSchema,
  outlookTokenSchema,
  magicLinkSendSchema,
  magicLinkVerifySchema,
  registerWithOrgSchema,
} from '../../validations/auth.validations';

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
    const errorParam = (req.query.error || req.query.error_description) as string;
    if (errorParam) {
      return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent(errorParam)}`);
    }

    const code = req.query.code as string;
    if (!code) {
      return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent('Authorization code is missing')}`);
    }

    const googleProfile = await getGoogleUserFromCode(code);
    const authData = await upsertOAuthUser(googleProfile);

    const userJson = encodeURIComponent(JSON.stringify(authData.user));
    const redirectUrl = `${config.frontendUrl}/oauth/callback?token=${authData.token}&user=${userJson}&provider=google`;
    return res.redirect(redirectUrl);
  } catch (error: any) {
    const msg = error.response?.data?.error_description || error.response?.data?.error || error.message || 'Google OAuth authentication failed';
    return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent(msg)}`);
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
    const errorParam = (req.query.error || req.query.error_description) as string;
    if (errorParam) {
      return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent(errorParam)}`);
    }

    const code = req.query.code as string;
    if (!code) {
      return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent('Authorization code is missing')}`);
    }

    const outlookProfile = await getOutlookUserFromCode(code);
    const authData = await upsertOAuthUser(outlookProfile);

    const userJson = encodeURIComponent(JSON.stringify(authData.user));
    const redirectUrl = `${config.frontendUrl}/oauth/callback?token=${authData.token}&user=${userJson}&provider=outlook`;
    return res.redirect(redirectUrl);
  } catch (error: any) {
    const msg = error.response?.data?.error_description || error.response?.data?.error || error.message || 'Outlook OAuth authentication failed';
    return res.redirect(`${config.frontendUrl}/login?error=${encodeURIComponent(msg)}`);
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

export const sendMagicLink = async (req: Request, res: Response) => {
  try {
    const parseResult = magicLinkSendSchema.safeParse(req.body);
    if (!parseResult.success) {
      return sendError(res, 400, 'Validation Error', parseResult.error.flatten());
    }

    const { email } = parseResult.data;
    const existingUser = await findUserByEmail(email.toLowerCase());
    if (!existingUser) {
      return sendError(res, 404, 'No account found with this email. Please sign up first.');
    }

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
