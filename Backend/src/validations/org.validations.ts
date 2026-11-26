import { z } from 'zod';

export const createOrgSchema = z.preprocess(
  (body: any) => {
    if (body && typeof body === 'object') {
      const companyName = body.companyName || body.name;
      return { ...body, companyName };
    }
    return body;
  },
  z.object({
    companyName: z.string().min(1, 'Company name is required'),
    phone: z.string().optional(),
    plan: z.string().optional().default('enterprise'),
  })
);

export const updateOrgSchema = z.preprocess(
  (body: any) => {
    if (body && typeof body === 'object') {
      const companyName = body.companyName || body.name;
      return { ...body, ...(companyName !== undefined ? { companyName } : {}) };
    }
    return body;
  },
  z.object({
    companyName: z.string().min(1).optional(),
    phone: z.string().optional(),
    plan: z.string().optional(),
  })
);
