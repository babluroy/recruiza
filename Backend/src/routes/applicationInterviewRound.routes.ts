import { Router } from 'express';
import {
  getApplicationInterviewRoundById,
  updateApplicationInterviewRound,
  deleteApplicationInterviewRound,
} from '../controllers/jobApplications';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// ==========================================
// APPLICATION INTERVIEW ROUNDS DIRECT ROUTES
// ==========================================

// Get interview round details by round ID
router.get('/:id', authenticateToken, getApplicationInterviewRoundById);

// Update interview round status, result, score, scheduled date, or feedback
router.put('/:id', authenticateToken, updateApplicationInterviewRound);
router.patch('/:id', authenticateToken, updateApplicationInterviewRound);

// Delete an interview round
router.delete('/:id', authenticateToken, deleteApplicationInterviewRound);

export default router;
