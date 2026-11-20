import React, { useEffect, useState } from 'react';
import { interviewApi } from '../../api/interview.api';
import { Interview, InterviewScore, InterviewResult } from '../../types';
import { Button } from '../../components/ui/button';
import { extractArray } from '../../lib/utils';
import {
  CalendarCheck,
  RefreshCw,
  Video,
  Download,
  Calendar,
  MessageSquare,
  CheckCircle2,
  Clock,
  User,
  Search,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';

export const InterviewsPage: React.FC = () => {
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  // Feedback modal state
  const [selectedInterview, setSelectedInterview] = useState<Interview | null>(null);
  const [score, setScore] = useState<InterviewScore>('Good');
  const [result, setResult] = useState<InterviewResult>('passed');
  const [feedback, setFeedback] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const res = await interviewApi.getAll();
      setInterviews(extractArray<Interview>(res.data, 'interviews'));
    } catch (err) {
      console.error('Failed to load interviews', err);
      setInterviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInterviews();
  }, []);

  const handleSyncCalendar = async (id: number) => {
    try {
      setSyncingId(id);
      await interviewApi.syncCalendar(id);
      fetchInterviews();
    } catch (err) {
      console.error('Failed to sync calendar', err);
    } finally {
      setSyncingId(null);
    }
  };

  const handleOpenFeedback = (interview: Interview) => {
    setSelectedInterview(interview);
    setScore(interview.score || 'Good');
    setResult(interview.result || 'passed');
    setFeedback(interview.feedback || '');
  };

  const handleSubmitFeedback = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInterview) return;
    try {
      setSubmittingFeedback(true);
      await interviewApi.submitFeedback(selectedInterview.id, {
        score,
        result,
        feedback,
      });
      setSelectedInterview(null);
      fetchInterviews();
    } catch (err) {
      console.error('Failed to submit feedback', err);
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const safeInterviews = Array.isArray(interviews) ? interviews : [];
  const filteredInterviews = safeInterviews.filter((interview) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const candidateMatch = String(interview.candidateName || interview.applicationId || '')
      .toLowerCase()
      .includes(query);
    const roundMatch = String(interview.jobTitle || `Round ${interview.roundNumber}`).toLowerCase().includes(query);
    return candidateMatch || roundMatch;
  });

  return (
    <div className="space-y-5">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Interview Schedules & Sync
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automated calendar synchronization, video room links, and evaluation scorecards.
          </p>
        </div>

        <Button
          onClick={fetchInterviews}
          variant="outline"
          size="sm"
          className="gap-1.5 text-xs h-8"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </Button>
      </div>

      {/* Main Interviews List */}
      {loading ? (
        <div className="py-16 text-center text-xs text-muted-foreground">
          Loading interviews...
        </div>
      ) : safeInterviews.length === 0 ? (
        <div className="rounded-lg border border-border border-dashed p-10 text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground">No interviews scheduled yet</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
              Advance applicants through the ATS Pipeline to schedule interview rounds with your technical pool.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-border bg-card divide-y divide-border overflow-hidden">
          {filteredInterviews.map((interview) => (
            <div
              key={interview.id}
              className="p-4 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-[13.5px] font-medium text-foreground">
                    {interview.candidateName
                      ? interview.candidateName
                      : `Candidate #${interview.applicationId || interview.id}`}
                  </span>

                  <span className="text-[11px] font-medium px-2 py-0.5 rounded-full border border-[#5E6AD2]/20 bg-[#5E6AD2]/10 text-[#5E6AD2] dark:text-[#818CF8]">
                    Round {interview.roundNumber}
                  </span>

                  <span
                    className={`inline-flex items-center gap-1 text-[10.5px] px-2 py-0.5 rounded-full font-medium border ${
                      interview.calendarSyncStatus === 'synced'
                        ? 'border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400'
                        : 'border-amber-500/20 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        interview.calendarSyncStatus === 'synced'
                          ? 'bg-emerald-500'
                          : 'bg-amber-500'
                      }`}
                    />
                    {interview.calendarSyncStatus === 'synced'
                      ? 'Calendar Synced'
                      : 'Sync Pending'}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1 text-[11.5px]">
                    <Clock className="w-3 h-3 text-muted-foreground/70" />
                    {new Date(interview.scheduledAt).toLocaleString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit',
                    })}{' '}
                    ({interview.durationMinutes || 45}m)
                  </span>
                  <span className="text-muted-foreground/40">•</span>
                  <span className="flex items-center gap-1 text-[11.5px]">
                    <User className="w-3 h-3 text-muted-foreground/70" />
                    Interviewer #{interview.interviewerId}
                  </span>
                </div>

                {interview.feedback && (
                  <div className="text-[11.5px] text-muted-foreground bg-muted/40 p-2 rounded-md border border-border/50 max-w-xl">
                    <span className="font-semibold text-foreground">Score ({interview.score}):</span>{' '}
                    "{interview.feedback}"
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2 shrink-0 pt-1 md:pt-0">
                {interview.meetingLink && (
                  <a
                    href={interview.meetingLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md bg-primary text-primary-foreground hover:bg-primary/90 transition-colors shadow-subtle h-7"
                  >
                    <Video className="w-3.5 h-3.5" />
                    Join Call
                  </a>
                )}

                <Button
                  variant="outline"
                  size="sm"
                  className="text-xs h-7 gap-1"
                  disabled={syncingId === interview.id}
                  onClick={() => handleSyncCalendar(interview.id)}
                >
                  <RefreshCw
                    className={`w-3 h-3 ${
                      syncingId === interview.id ? 'animate-spin' : ''
                    }`}
                  />
                  Sync
                </Button>

                <a
                  href={`http://localhost:5000/api/calendar/export/${interview.id}.ics`}
                  className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium border border-border rounded-md hover:bg-muted text-foreground transition-colors h-7"
                  title="Export ICS calendar file"
                >
                  <Download className="w-3 h-3 text-muted-foreground" />
                  ICS
                </a>

                <Button
                  variant="secondary"
                  size="sm"
                  className="text-xs h-7 gap-1"
                  onClick={() => handleOpenFeedback(interview)}
                >
                  <MessageSquare className="w-3 h-3" />
                  {interview.score ? 'Edit Score' : 'Scorecard'}
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Feedback & Score Modal */}
      <Dialog
        open={!!selectedInterview}
        onOpenChange={(open) => !open && setSelectedInterview(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Interview Evaluation & Scorecard</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Submit scorecard rating and technical notes for this interview round.
            </p>
          </DialogHeader>

          <form onSubmit={handleSubmitFeedback} className="space-y-3.5 pt-1">
            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Performance Score
              </label>
              <select
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={score}
                onChange={(e) => setScore(e.target.value as InterviewScore)}
              >
                <option value="Poor">Poor (Below Bar)</option>
                <option value="Average">Average (Borderline)</option>
                <option value="Good">Good (Meets Bar)</option>
                <option value="Excellent">Excellent (Strong Hire)</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Round Outcome
              </label>
              <select
                className="w-full h-8 px-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={result}
                onChange={(e) => setResult(e.target.value as InterviewResult)}
              >
                <option value="passed">Passed (Advance candidate)</option>
                <option value="failed">Failed</option>
                <option value="skipped">Skipped</option>
              </select>
            </div>

            <div>
              <label className="text-xs font-medium block mb-1 text-foreground">
                Evaluation Notes & Feedback *
              </label>
              <textarea
                className="w-full h-24 p-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Candidate demonstrated clean problem solving and solid system design fundamentals..."
                value={feedback}
                onChange={(e) => setFeedback(e.target.value)}
                required
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setSelectedInterview(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="sm" disabled={submittingFeedback}>
                {submittingFeedback ? 'Submitting...' : 'Save Feedback'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};
