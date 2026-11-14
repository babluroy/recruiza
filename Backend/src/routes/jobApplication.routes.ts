import { Router } from 'express';
import {
  createJobApplication,
  uploadResumeOnly,
  saveAiScreeningResult,
  getAllJobApplications,
  getPendingDecisionApplications,
  getJobApplicationById,
  updateJobApplication,
  updateJobApplicationStatus,
  finalizeCandidateDecision,
  deleteJobApplication,
  getApplicationInterviewRounds,
  createApplicationInterviewRound,
  getApplicationInterviewRoundById,
  updateApplicationInterviewRound,
  deleteApplicationInterviewRound,
} from '../controllers/jobApplications';
import { authenticateToken, authenticateInternalService } from '../middlewares/auth.middleware';
import { uploadResume } from '../middlewares/upload.middleware';

const router = Router();

// ==========================================
// JOB APPLICATIONS ROUTES
// ==========================================

// Dedicated internal callback for AI screening result (accepts applicationId in body or in URL)
router.post('/ai-screening-result', authenticateInternalService, saveAiScreeningResult);
router.post('/:id/ai-screening-result', authenticateInternalService, saveAiScreeningResult);

// Submit a new job application (candidate / recruiter) — accepts multipart/form-data with resume file
router.post('/', uploadResume.single('resume'), createJobApplication);

// Dedicated endpoint to upload resume only — returns { resumeUrl }
router.post('/upload-resume', uploadResume.single('resume'), uploadResumeOnly);

// Get all job applications with filtering and pagination
router.get('/', authenticateToken, getAllJobApplications);

// Get applications where all interview rounds passed and final decision is pending
router.get('/pending-decision', authenticateToken, getPendingDecisionApplications);

// Get a specific job application by ID
router.get('/:id', authenticateToken, getJobApplicationById);

// Update a job application
router.put('/:id', authenticateToken, updateJobApplication);
router.patch('/:id', authenticateToken, updateJobApplication);

// Update job application status / workflow stage
router.patch('/:id/status', authenticateToken, updateJobApplicationStatus);

// Finalize candidate selection / rejection after all interview rounds complete
router.post('/:id/decision', authenticateToken, finalizeCandidateDecision);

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
