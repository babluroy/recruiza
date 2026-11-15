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

router.post('/register', register);
router.post('/register-with-org', registerWithOrgController);
router.post('/login', login);

router.get('/google/url', getGoogleUrl);
router.get('/google/callback', googleCallback);
router.post('/google', googleTokenAuth);

router.get('/outlook/url', getOutlookUrl);
router.get('/outlook/callback', outlookCallback);
router.post('/outlook', outlookTokenAuth);

router.post('/email-id/send', sendMagicLink);
router.post('/email-id/verify', verifyMagicLinkController);
router.post('/magic-link/send', sendMagicLink);
router.post('/magic-link/verify', verifyMagicLinkController);

router.get('/me', authenticateToken, getMe);

export default router;
