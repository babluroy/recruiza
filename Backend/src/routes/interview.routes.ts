import { Router } from 'express';
import {
  getAllInterviews,
  getInterviewById,
  submitInterviewFeedback,
  cancelInterview,
} from '../controllers/interviews';
import {
  syncInterviewCalendar,
  getInterviewCalendarLinks,
  exportInterviewIcs,
  cancelInterviewCalendar,
} from '../controllers/calendar';
import { authenticateToken, requireOrgContext } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', authenticateToken, requireOrgContext, getAllInterviews);
router.get('/:id', authenticateToken, requireOrgContext, getInterviewById);
router.post('/:id/cancel', authenticateToken, requireOrgContext, cancelInterview);
router.delete('/:id', authenticateToken, requireOrgContext, cancelInterview);

// Calendar integrations
router.post('/:interviewId/sync-calendar', authenticateToken, requireOrgContext, syncInterviewCalendar);
router.get('/:interviewId/calendar-links', authenticateToken, requireOrgContext, getInterviewCalendarLinks);
router.get('/:interviewId/export.ics', exportInterviewIcs);
router.delete('/:interviewId/calendar', authenticateToken, requireOrgContext, cancelInterviewCalendar);

// Submit interviewer feedback (supports JWT Bearer for assigned interviewer / org admin OR signed feedback token)
router.post('/:id/feedback', submitInterviewFeedback);
router.patch('/:id/feedback', submitInterviewFeedback);

export default router;
