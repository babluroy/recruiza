import { Router } from 'express';
import {
  createJobPost,
  getAllJobPosts,
  getJobPostById,
  updateJobPost,
  deleteJobPost,
} from '../controllers/jobPosts';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// Create job post
router.post('/', authenticateToken, createJobPost);
// Get all job posts with filters
router.get('/', authenticateToken, getAllJobPosts);
// Get job post by id
router.get('/:id', authenticateToken, getJobPostById);
// update job post
router.put('/:id', authenticateToken, updateJobPost);
// update job post status
router.patch('/:id', authenticateToken, updateJobPost);
// delete job post
router.delete('/:id', authenticateToken, deleteJobPost);

export default router;
