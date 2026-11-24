import { Router } from 'express';
import {
  createInterviewer,
  getAllInterviewers,
  getMyInterviewerProfile,
  getInterviewerById,
  updateInterviewer,
  updateInterviewerAvailability,
  deleteInterviewer,
} from '../controllers/interviewers';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateToken, requireOrgContext);

router.post('/', createInterviewer);
router.get('/', getAllInterviewers);
router.get('/me', getMyInterviewerProfile);
router.get('/:id', getInterviewerById);
router.put('/:id', updateInterviewer);
router.patch('/:id', updateInterviewer);
router.put('/:id/availability', updateInterviewerAvailability);
router.patch('/:id/availability', updateInterviewerAvailability);
router.delete('/:id', deleteInterviewer);

export default router;
