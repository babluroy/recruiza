import { Router } from 'express';
import {
  createOrg,
  getAllOrgs,
  getOrgById,
  updateOrg,
  deleteOrg,
} from '../controllers/orgs';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

router.post('/', authenticateToken, createOrg);
router.get('/', authenticateToken, getAllOrgs);
router.get('/:id', authenticateToken, getOrgById);
router.put('/:id', authenticateToken, updateOrg);
router.patch('/:id', authenticateToken, updateOrg);
router.delete('/:id', authenticateToken, deleteOrg);

export default router;
