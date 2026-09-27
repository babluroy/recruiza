import { Router } from 'express';
import {
  getMyOrgs,
  getOrgMembers,
  addOrgMember,
  updateOrgMemberRole,
  removeOrgMember,
} from '../controllers/orgMembers';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

router.get('/my-orgs', authenticateToken, getMyOrgs);
router.get('/:orgId/members', authenticateToken, getOrgMembers);
router.post('/:orgId/members', authenticateToken, addOrgMember);
router.patch('/:orgId/members/:userId', authenticateToken, updateOrgMemberRole);
router.delete('/:orgId/members/:userId', authenticateToken, removeOrgMember);

export default router;
