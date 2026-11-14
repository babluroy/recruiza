import { Router } from 'express';
import {
  syncInterviewCalendar,
  getInterviewCalendarLinks,
  exportInterviewIcs,
  cancelInterviewCalendar,
} from '../controllers/calendar';
import { authenticateToken } from '../middlewares/auth.middleware';

const router = Router();

// ==========================================
// INTERVIEW CALENDAR SYNC & EVENT ROUTES
// ==========================================

// Manually trigger or refresh meeting link & iCalendar (.ics) invite for an interview
router.post('/sync/:interviewId', authenticateToken, syncInterviewCalendar);

// Get 1-click Google, Outlook, and Office 365 add links for an interview
router.get('/links/:interviewId', authenticateToken, getInterviewCalendarLinks);

// Download standard RFC 5545 iCalendar (.ics) invite
router.get('/export/:interviewId.ics', exportInterviewIcs);
router.get('/export/:interviewId', exportInterviewIcs);

// Cancel interview calendar event
router.delete('/events/:interviewId', authenticateToken, cancelInterviewCalendar);

export default router;
