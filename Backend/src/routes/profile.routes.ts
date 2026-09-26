import { Router } from 'express';
import {
  getMyProfile,
  upsertMyProfile,
  getAllProfiles,
  getProfileById,
  updateProfile,
  deleteProfile,
} from '../controllers/profile';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// Current user profile endpoints
router.get('/me', authenticateToken, getMyProfile);
router.post('/me', authenticateToken, upsertMyProfile);
router.put('/me', authenticateToken, upsertMyProfile);

// Profile management endpoints
router.get('/', authenticateToken, getAllProfiles);
router.get('/:id', authenticateToken, getProfileById);
router.put('/:id', authenticateToken, updateProfile);
router.patch('/:id', authenticateToken, updateProfile);
router.delete('/:id', authenticateToken, deleteProfile);

export default router;
