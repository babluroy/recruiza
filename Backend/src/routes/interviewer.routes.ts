import { Router } from 'express';
import {
  createInterviewer,
  getAllInterviewers,
  getInterviewerById,
  updateInterviewer,
  updateInterviewerAvailability,
  deleteInterviewer,
} from '../controllers/interviewers';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

// Enforce authentication & tenant verification on all interviewer endpoints
router.use(authenticateToken, requireOrgContext);

// Create / register a new interviewer
router.post('/', createInterviewer);

// Get all registered interviewers for the authenticated organization
router.get('/', getAllInterviewers);

// Get a specific interviewer by ID
router.get('/:id', getInterviewerById);

// Update interviewer details (name, email, roles, availability, isActive)
router.put('/:id', updateInterviewer);
router.patch('/:id', updateInterviewer);

// Update interviewer availability schedule
router.put('/:id/availability', updateInterviewerAvailability);
router.patch('/:id/availability', updateInterviewerAvailability);

// Delete an interviewer
router.delete('/:id', deleteInterviewer);

export default router;

