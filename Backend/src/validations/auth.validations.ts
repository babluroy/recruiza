import { z } from 'zod';

export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const googleTokenSchema = z
  .object({
    idToken: z.string().optional(),
    accessToken: z.string().optional(),
  })
  .refine((data) => data.idToken || data.accessToken, {
    message: 'Either idToken or accessToken must be provided',
  });

export const outlookTokenSchema = z.object({
  accessToken: z.string().min(1, 'accessToken is required'),
});

export const magicLinkSendSchema = z.object({
  email: z.string().email('Invalid email address'),
});

export const magicLinkVerifySchema = z.object({
  email: z.string().email('Invalid email address'),
  token: z.string().min(1, 'Token is required'),
});

export const registerWithOrgSchema = z.preprocess(
  (body: any) => {
    if (body && typeof body === 'object') {
      const companyName = body.companyName || body.orgName;
      return { ...body, companyName };
    }
    return body;
  },
  z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters long'),
    companyName: z.string().min(1, 'Company name is required'),
    phone: z.string().optional(),
    plan: z.string().optional().default('enterprise'),
  })
);
