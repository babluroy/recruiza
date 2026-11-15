import { Router } from 'express';
import {
  getApplicationInterviewRoundById,
  updateApplicationInterviewRound,
  deleteApplicationInterviewRound,
} from '../controllers/jobApplications';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateToken, requireOrgContext);

router.get('/:id', getApplicationInterviewRoundById);
router.put('/:id', updateApplicationInterviewRound);
router.patch('/:id', updateApplicationInterviewRound);
router.delete('/:id', deleteApplicationInterviewRound);

export default router;
