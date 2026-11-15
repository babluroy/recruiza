import { Router } from 'express';
import {
  syncInterviewCalendar,
  getInterviewCalendarLinks,
  exportInterviewIcs,
  cancelInterviewCalendar,
} from '../controllers/calendar';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

router.post('/sync/:interviewId', authenticateToken, requireOrgContext, syncInterviewCalendar);
router.get('/links/:interviewId', authenticateToken, requireOrgContext, getInterviewCalendarLinks);
router.get('/export/:interviewId.ics', exportInterviewIcs);
router.get('/export/:interviewId', exportInterviewIcs);
router.delete('/events/:interviewId', authenticateToken, requireOrgContext, cancelInterviewCalendar);

export default router;
