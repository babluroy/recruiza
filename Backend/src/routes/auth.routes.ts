import { Router } from 'express';
import {
  register,
  login,
  getGoogleUrl,
  googleCallback,
  googleTokenAuth,
  getOutlookUrl,
  outlookCallback,
  outlookTokenAuth,
  sendMagicLink,
  verifyMagicLinkController,
  getMe,
  registerWithOrgController,
} from '../controllers/auth';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// ------------------------------------------
// 1. EMAIL & PASSWORD OPTION
// ------------------------------------------
router.post('/register', register);
router.post('/register-with-org', registerWithOrgController);
router.post('/login', login);

// ------------------------------------------
// 2. OAUTH SIGNUP / LOGIN (GMAIL / GOOGLE)
// ------------------------------------------
router.get('/google/url', getGoogleUrl);
router.get('/google/callback', googleCallback);
router.post('/google', googleTokenAuth);

// ------------------------------------------
// 3. OAUTH SIGNUP / LOGIN (OUTLOOK / MICROSOFT)
// ------------------------------------------
router.get('/outlook/url', getOutlookUrl);
router.get('/outlook/callback', outlookCallback);
router.post('/outlook', outlookTokenAuth);

// ------------------------------------------
// 4. OAUTH SIGNUP USING EMAIL ID (MAGIC LINK)
// ------------------------------------------
router.post('/email-id/send', sendMagicLink);
router.post('/email-id/verify', verifyMagicLinkController);
router.post('/magic-link/send', sendMagicLink);
router.post('/magic-link/verify', verifyMagicLinkController);

// ------------------------------------------
// 5. PROTECTED USER PROFILE
// ------------------------------------------
router.get('/me', authenticateToken, getMe);

export default router;
