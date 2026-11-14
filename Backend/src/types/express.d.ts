import { AuthTokenPayload } from './index';

declare global {
  namespace Express {
    interface Request {
      user?: AuthTokenPayload;
      orgId?: number;
      orgRole?: string;
    }
  }
}
