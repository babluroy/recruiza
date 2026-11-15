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
import { authenticateToken, authenticateInternalService, requireOrgContext } from '../middlewares/auth.middleware';
import { uploadResume } from '../middlewares/upload.middleware';

const router = Router();

// Internal callback for AI screening result
router.post('/ai-screening-result', authenticateInternalService, saveAiScreeningResult);
router.post('/:id/ai-screening-result', authenticateInternalService, saveAiScreeningResult);

router.post('/', uploadResume.single('resume'), createJobApplication);
router.post('/upload-resume', uploadResume.single('resume'), uploadResumeOnly);

router.get('/', authenticateToken, requireOrgContext, getAllJobApplications);
router.get('/pending-decision', authenticateToken, requireOrgContext, getPendingDecisionApplications);
router.get('/:id', authenticateToken, requireOrgContext, getJobApplicationById);
router.put('/:id', authenticateToken, requireOrgContext, updateJobApplication);
router.patch('/:id', authenticateToken, requireOrgContext, updateJobApplication);
router.patch('/:id/status', authenticateToken, requireOrgContext, updateJobApplicationStatus);
router.post('/:id/decision', authenticateToken, requireOrgContext, finalizeCandidateDecision);
router.delete('/:id', authenticateToken, requireOrgContext, deleteJobApplication);

// Application interview rounds
router.get('/:applicationId/rounds', authenticateToken, requireOrgContext, getApplicationInterviewRounds);
router.post('/:applicationId/rounds', authenticateToken, requireOrgContext, createApplicationInterviewRound);
router.get('/:applicationId/rounds/:roundId', authenticateToken, requireOrgContext, getApplicationInterviewRoundById);
router.put('/:applicationId/rounds/:roundId', authenticateToken, requireOrgContext, updateApplicationInterviewRound);
router.patch('/:applicationId/rounds/:roundId', authenticateToken, requireOrgContext, updateApplicationInterviewRound);
router.delete('/:applicationId/rounds/:roundId', authenticateToken, requireOrgContext, deleteApplicationInterviewRound);

export default router;
