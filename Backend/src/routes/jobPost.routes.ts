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

router.post('/', authenticateToken, createJobPost);
router.get('/', authenticateToken, getAllJobPosts);
router.get('/:id', authenticateToken, getJobPostById);
router.put('/:id', authenticateToken, updateJobPost);
router.patch('/:id', authenticateToken, updateJobPost);
router.delete('/:id', authenticateToken, deleteJobPost);
// TODO: Filter job posts - by user, status, date
// TODO: Save Draft jobs, publish jobs
// TODO: Get job posts by user

export default router;
