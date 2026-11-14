import { Router } from 'express';
import {
  getApplicationInterviewRoundById,
  updateApplicationInterviewRound,
  deleteApplicationInterviewRound,
} from '../controllers/jobApplications';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

// ==========================================
// APPLICATION INTERVIEW ROUNDS DIRECT ROUTES
// ==========================================

router.use(authenticateToken, requireOrgContext);

// Get interview round details by round ID
router.get('/:id', getApplicationInterviewRoundById);

// Update interview round status, result, score, scheduled date, or feedback
router.put('/:id', updateApplicationInterviewRound);
router.patch('/:id', updateApplicationInterviewRound);

// Delete an interview round
router.delete('/:id', deleteApplicationInterviewRound);

export default router;
