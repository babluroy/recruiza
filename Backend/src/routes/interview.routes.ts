import { Router } from 'express';
import {
  getAllInterviews,
  getInterviewById,
  submitInterviewFeedback,
} from '../controllers/interviews';
import {
  syncInterviewCalendar,
  getInterviewCalendarLinks,
  exportInterviewIcs,
  cancelInterviewCalendar,
} from '../controllers/calendar';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', authenticateToken, getAllInterviews);
router.get('/:id', authenticateToken, getInterviewById);

// Calendar integrations
router.post('/:interviewId/sync-calendar', authenticateToken, syncInterviewCalendar);
router.get('/:interviewId/calendar-links', authenticateToken, getInterviewCalendarLinks);
router.get('/:interviewId/export.ics', exportInterviewIcs);
router.delete('/:interviewId/calendar', authenticateToken, cancelInterviewCalendar);

// Submit interviewer feedback (supports JWT Bearer for assigned interviewer / org admin OR signed feedback token)
router.post('/:id/feedback', submitInterviewFeedback);
router.patch('/:id/feedback', submitInterviewFeedback);

export default router;
