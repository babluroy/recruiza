import { Router } from 'express';
import {
  createJobApplication,
  getAllJobApplications,
  getJobApplicationById,
  updateJobApplication,
  updateJobApplicationStatus,
  deleteJobApplication,
  getApplicationInterviewRounds,
  createApplicationInterviewRound,
  getApplicationInterviewRoundById,
  updateApplicationInterviewRound,
  deleteApplicationInterviewRound,
} from '../controllers/jobApplications';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// ==========================================
// JOB APPLICATIONS ROUTES
// ==========================================

// Submit a new job application (candidate / recruiter)
router.post('/', createJobApplication);

// Get all job applications with filtering and pagination
router.get('/', authenticateToken, getAllJobApplications);

// Get a specific job application by ID
router.get('/:id', authenticateToken, getJobApplicationById);

// Update a job application
router.put('/:id', authenticateToken, updateJobApplication);
router.patch('/:id', authenticateToken, updateJobApplication);

// Update job application status / workflow stage
router.patch('/:id/status', authenticateToken, updateJobApplicationStatus);

// Delete a job application
router.delete('/:id', authenticateToken, deleteJobApplication);

// ==========================================
// NESTED APPLICATION INTERVIEW ROUNDS ROUTES
// ==========================================

// Get all interview rounds for a specific job application
router.get('/:applicationId/rounds', authenticateToken, getApplicationInterviewRounds);

// Manually add an interview round to an application
router.post('/:applicationId/rounds', authenticateToken, createApplicationInterviewRound);

// Get a specific interview round for an application
router.get('/:applicationId/rounds/:roundId', authenticateToken, getApplicationInterviewRoundById);

// Update interview round status, result, score, schedule, or feedback
router.put('/:applicationId/rounds/:roundId', authenticateToken, updateApplicationInterviewRound);
router.patch('/:applicationId/rounds/:roundId', authenticateToken, updateApplicationInterviewRound);

// Delete an interview round
router.delete('/:applicationId/rounds/:roundId', authenticateToken, deleteApplicationInterviewRound);

export default router;
