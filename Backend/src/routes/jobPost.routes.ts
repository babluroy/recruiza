import { Router } from 'express';
import {
  createJobPost,
  getAllJobPosts,
  getJobPostById,
  getPublicJobPostById,
  updateJobPost,
  deleteJobPost,
  resetJobApplicationLimit,
} from '../controllers/jobPosts';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

// Public endpoints for candidates to view job details
router.get('/public/:id', getPublicJobPostById);
router.get('/:id/public', getPublicJobPostById);

// Enforce authentication & tenant verification on all job post management endpoints
router.use(authenticateToken, requireOrgContext);

// Create job post
router.post('/', createJobPost);
// Get all job posts with filters
router.get('/', getAllJobPosts);
// Get job post by id
router.get('/:id', getJobPostById);
// update job post
router.put('/:id', updateJobPost);
// update job post status
router.patch('/:id', updateJobPost);
// reset job application limit
router.post('/:id/reset-application-limit', resetJobApplicationLimit);
// delete job post
router.delete('/:id', deleteJobPost);

export default router;
