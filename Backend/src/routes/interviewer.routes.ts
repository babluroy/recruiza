import { Router } from 'express';
import {
  createInterviewer,
  getAllInterviewers,
  getInterviewerById,
  updateInterviewer,
  updateInterviewerAvailability,
  deleteInterviewer,
} from '../controllers/interviewers';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// Create / register a new interviewer
router.post('/', authenticateToken, createInterviewer);

// Get all registered interviewers (with optional orgId, role, search, isActive, pagination)
router.get('/', authenticateToken, getAllInterviewers);

// Get a specific interviewer by ID (including scheduled interviews)
router.get('/:id', authenticateToken, getInterviewerById);

// Update interviewer details (name, email, roles, availability, isActive)
router.put('/:id', authenticateToken, updateInterviewer);
router.patch('/:id', authenticateToken, updateInterviewer);

// Update interviewer availability schedule
router.put('/:id/availability', authenticateToken, updateInterviewerAvailability);
router.patch('/:id/availability', authenticateToken, updateInterviewerAvailability);

// Delete an interviewer
router.delete('/:id', authenticateToken, deleteInterviewer);

export default router;

