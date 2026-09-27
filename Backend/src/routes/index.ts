import { Router } from 'express';
import healthRoutes from './health.routes';
import authRoutes from './auth.routes';
import orgRoutes from './org.routes';
import orgMemberRoutes from './orgMember.routes';
import profileRoutes from './profile.routes';
import jobPostRoutes from './jobPost.routes';

const router = Router();

router.use('/health', healthRoutes);
router.use('/auth', authRoutes);
router.use('/orgs', orgRoutes);
router.use('/org-members', orgMemberRoutes);
router.use('/profiles', profileRoutes);
router.use('/job-posts', jobPostRoutes);

export default router;
