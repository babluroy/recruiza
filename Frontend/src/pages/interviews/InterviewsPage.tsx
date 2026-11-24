import React, { useEffect, useState } from 'react';
import {
  interviewApi,
  InterviewCalendarLinks,
  InterviewDetail,
} from '../../api/interview.api';
import { interviewerApi } from '../../api/interviewer.api';
import { Interview, InterviewScore, InterviewResult, Interviewer, PaginationInfo } from '../../types';
import { useOrgStore } from '../../store/orgStore';
import { useAuthStore } from '../../store/authStore';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { extractArray, cn } from '../../lib/utils';
import { InterviewsListSkeleton } from '../../components/shared/SkeletonLoaders';
import {
  CalendarCheck,
  RefreshCw,
  Video,
  Download,
  Calendar,
  CalendarX,
  MessageSquare,
  Clock,
  User,
  Search,
  ExternalLink,
  Copy,
  Check,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  XCircle,
  AlertTriangle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import { ConfirmDialog } from '../../components/ui/confirm-dialog';
import { CandidateDetailDialog } from '../../components/applications/CandidateDetailDialog';

export const InterviewsPage: React.FC = () => {
  const { currentOrg } = useOrgStore();
  const { user } = useAuthStore();
  const isInterviewer = currentOrg?.role === 'member';
  const canCancel = currentOrg?.role === 'owner' || currentOrg?.role === 'admin';
  const [myInterviewer, setMyInterviewer] = useState<Interviewer | null>(null);

  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncingId, setSyncingId] = useState<number | null>(null);
  const [cancellingId, setCancellingId] = useState<number | null>(null);
  const [cancelCalendarId, setCancelCalendarId] = useState<number | null>(null);

  // Cancel interview modal state (HR/Admins only)
  const [interviewToCancel, setInterviewToCancel] = useState<Interview | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'scheduled' | 'cancelled'>('scheduled');

  // Pagination State
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(10);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);

  // Calendar Links modal state
  const [calendarLinksModalOpen, setCalendarLinksModalOpen] = useState(false);
  const [calendarLinksData, setCalendarLinksData] = useState<InterviewCalendarLinks | null>(null);
  const [loadingLinksId, setLoadingLinksId] = useState<number | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Feedback modal state
  const [selectedInterview, setSelectedInterview] = useState<InterviewDetail | null>(null);
  const [score, setScore] = useState<InterviewScore>('Good');
  const [result, setResult] = useState<InterviewResult>('passed');
  const [feedback, setFeedback] = useState('');
  const [submittingFeedback, setSubmittingFeedback] = useState(false);

  // Candidate detail dialog state (ATS Drawer)
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [candidateModalTab, setCandidateModalTab] = useState<'profile' | 'rounds' | 'decision'>('profile');

  useEffect(() => {
    if (isInterviewer) {
      interviewerApi
        .getMe()
        .then((res) => {
          const data = (res.data as any)?.data || res.data;
          if (data) setMyInterviewer(data);
        })
        .catch(() => { });
    }
  }, [isInterviewer]);

  const handleOpenCandidate = (
    applicationId: number,
    tab: 'profile' | 'rounds' | 'decision' = 'rounds'
  ) => {
    setSelectedCandidateId(applicationId);
    setCandidateModalTab(isInterviewer ? 'rounds' : tab);
  };

  const fetchInterviews = async () => {
    try {
      setLoading(true);
      const params: any = {
        page,
        limit,
        result: 'pending', // Only show interviews whose result is not yet declared
      };
      if (statusFilter !== 'all') {
        params.status = statusFilter;
      }
      const res = await interviewApi.getAll(params);
      const raw = (res.data as any)?.data || res.data;
      setInterviews(extractArray<Interview>(res.data, 'interviews'));
      if (raw?.pagination) {
        setPagination(raw.pagination);
      } else {
        setPagination(null);
      }
    } catch (err) {
      console.error('Failed to load interviews', err);
      setInterviews([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  };

  // Reset to page 1 when filter changes
  useEffect(() => {
    setPage(1);
  }, [statusFilter]);

  useEffect(() => {
    fetchInterviews();
  }, [page, limit, statusFilter, currentOrg?.id]);

  const handleSyncCalendar = async (id: number) => {
    try {
      setSyncingId(id);
      await interviewApi.syncCalendar(id);
      fetchInterviews();
    } catch (err: any) {
      console.error('Failed to sync calendar', err);
      alert(err.response?.data?.message || err.message || 'Failed to sync calendar');
    } finally {
      setSyncingId(null);
    }
  };

  const handleConfirmCancelCalendar = async () => {
    if (!cancelCalendarId) return;
    try {
      setCancellingId(cancelCalendarId);
      await interviewApi.cancelCalendar(cancelCalendarId);
      setCancelCalendarId(null);
      fetchInterviews();
    } catch (err: any) {
      console.error('Failed to cancel calendar event', err);
      alert(err.response?.data?.message || err.message || 'Failed to cancel calendar event');
    } finally {
      setCancellingId(null);
    }
  };

  const handleConfirmCancelInterview = async () => {
    if (!interviewToCancel) return;
    try {
      setCancelling(true);
      setCancelError(null);
      await interviewApi.cancelInterview(interviewToCancel.id, cancelReason.trim() || undefined);
      setInterviewToCancel(null);
      setCancelReason('');
      await fetchInterviews();
    } catch (err: any) {
      console.error('Failed to cancel interview', err);
      setCancelError(err.response?.data?.message || err.message || 'Failed to cancel interview');
    } finally {
      setCancelling(false);
    }
  };

  const handleOpenCalendarLinks = async (interviewId: number) => {
    try {
      setLoadingLinksId(interviewId);
      const res = await interviewApi.getCalendarLinks(interviewId);
      const links = (res.data as any)?.data || res.data;
      setCalendarLinksData(links);
      setCalendarLinksModalOpen(true);
    } catch (err: any) {
      console.error('Failed to get calendar links', err);
      alert(err.response?.data?.message || err.message || 'Failed to fetch calendar links');
    } finally {
      setLoadingLinksId(null);
    }
  };

  const handleOpenFeedback = async (interview: Interview) => {
    // Populate immediately with cached values
    setSelectedInterview(interview as InterviewDetail);
    setScore(interview.score || 'Good');
    setResult(interview.result || 'passed');
    setFeedback(interview.feedback || '');

    // Fetch fresh interview details (including feedbackToken/feedbackUrl if generated)
    try {
      const res = await interviewApi.getById(interview.id);
      const fresh = (res.data as any)?.data || res.data || interview;
      setSelectedInterview(fresh);
      if (fresh.score) setScore(fresh.score);
      if (fresh.result) setResult(fresh.result);
      if (fresh.feedback) setFeedback(fresh.feedback);
    } catch (err) {
      console.warn('Could not load fresh interview details by ID', err);
    }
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
    } catch (err: any) {
      console.error('Failed to submit feedback', err);
      alert(err.response?.data?.message || err.message || 'Failed to submit feedback');
    } finally {
      setSubmittingFeedback(false);
    }
  };

  const copyToClipboard = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const safeInterviews = Array.isArray(interviews) ? interviews : [];
  const filteredInterviews = safeInterviews.filter((interview) => {
    // If the interview result is declared (not pending), stop showing it on this page
    if (interview.result && interview.result !== 'pending') return false;

    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    const candidateName = interview.candidate?.name || interview.candidateName || '';
    const candidateEmail = interview.candidate?.email || interview.candidateEmail || '';
    const candidateMatch = String(`${candidateName} ${candidateEmail} ${interview.applicationId}`)
      .toLowerCase()
      .includes(query);
    const roundMatch = String(interview.jobTitle || `Round ${interview.roundNumber}`).toLowerCase().includes(query);
    const interviewerName = interview.interviewer?.name || interview.interviewerName || '';
    const interviewerMatch = String(`${interviewerName} ${interview.interviewerId}`)
      .toLowerCase()
      .includes(query);
    return candidateMatch || roundMatch || interviewerMatch;
  });

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col gap-3.5">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2.5 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Interview Schedules & Sync
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Automated calendar synchronization, 1-click calendar links, video calls, and scorecards.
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

      {/* Filter and Search Toolbar */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
          <Input
            placeholder="Search interviews by candidate, title, or round..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-8 text-xs h-8"
          />
        </div>

        <div className="flex items-center gap-1 bg-secondary/50 p-0.5 rounded-lg border border-border text-xs self-start sm:self-auto">
          {(['scheduled', 'all', 'cancelled'] as const).map((filter) => (
            <button
              key={filter}
              type="button"
              onClick={() => setStatusFilter(filter)}
              className={`px-2.5 py-1 rounded-md text-xs font-medium capitalize transition-colors ${statusFilter === filter
                ? 'bg-background text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
                }`}
            >
              {filter}
            </button>
          ))}
        </div>
      </div>

      {/* Main Interviews List */}
      {loading && interviews.length === 0 ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5">
          <InterviewsListSkeleton count={5} />
        </div>
      ) : safeInterviews.length === 0 ? (
        <div className="flex-1 min-h-0 rounded-lg border border-border border-dashed p-10 flex flex-col items-center justify-center text-center space-y-3">
          <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
            <CalendarCheck className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground">No interviews found</h3>
            <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
              {statusFilter !== 'all' || searchQuery
                ? 'No interviews match your active filter criteria.'
                : 'Advance applicants through the ATS Pipeline to schedule interview rounds with your technical pool.'}
            </p>
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 rounded-lg border border-border bg-card overflow-hidden shadow-subtle flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-border">
            {filteredInterviews.map((interview) => (
              <div
                key={interview.id}
                className="p-4 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-muted/30 transition-colors"
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleOpenCandidate(interview.applicationId, isInterviewer ? 'rounds' : 'profile')}
                      className="text-[13.5px] font-semibold text-foreground hover:text-primary hover:underline transition-colors text-left flex items-center gap-1.5 group cursor-pointer"
                      title="View candidate details, resume, and ATS pipeline"
                    >
                      <div className="w-5 h-5 rounded-full bg-primary/10 text-primary font-semibold flex items-center justify-center shrink-0 text-[10px]">
                        {(interview.candidate?.name || interview.candidateName || 'C').charAt(0).toUpperCase()}
                      </div>
                      <span>
                        {interview.candidate?.name ||
                          interview.candidateName ||
                          `Candidate #${interview.applicationId || interview.id}`}
                      </span>
                      <ExternalLink className="w-3 h-3 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                    </button>

                    {(interview.candidate?.email || interview.candidateEmail) && (
                      <span className="text-[11px] text-muted-foreground hidden sm:inline">
                        {interview.candidate?.email || interview.candidateEmail}
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenCandidate(interview.applicationId, 'rounds')}
                      className="text-[11px] font-medium px-2 py-0.5 rounded-full border border-[#5E6AD2]/20 bg-[#5E6AD2]/10 text-[#5E6AD2] dark:text-[#818CF8] hover:bg-[#5E6AD2]/20 transition-colors cursor-pointer"
                      title="View candidate interview rounds"
                    >
                      Round {interview.roundNumber}
                    </button>

                    {interview.status && (
                      <span
                        className={cn(
                          'text-[10.5px] px-2 py-0.5 rounded-full font-medium border capitalize',
                          interview.status === 'cancelled'
                            ? 'bg-destructive/10 text-destructive border-destructive/20'
                            : 'bg-secondary/60 text-secondary-foreground border-border'
                        )}
                      >
                        {interview.status}
                      </span>
                    )}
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
                      {interview.interviewerName || `Interviewer #${interview.interviewerId}`}
                    </span>
                    {interview.jobTitle && (
                      <>
                        <span className="text-muted-foreground/40">•</span>
                        <span className="text-[11.5px] text-foreground font-medium">
                          {interview.jobTitle}
                        </span>
                      </>
                    )}
                  </div>

                  {interview.feedback && (
                    <div className="text-[11.5px] text-muted-foreground bg-muted/40 p-2 rounded-md border border-border/50 max-w-xl">
                      <span className="font-semibold text-foreground">Score ({interview.score}):</span>{' '}
                      "{interview.feedback}"
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex flex-wrap items-center gap-1.5 shrink-0 pt-1 md:pt-0">
                  {/* View Candidate Dedicated Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 gap-1 font-medium bg-background hover:bg-secondary border-border"
                    onClick={() => handleOpenCandidate(interview.applicationId, 'profile')}
                    title="Open candidate profile, resume, notes and round progression"
                  >
                    <User className="w-3.5 h-3.5 text-primary" />
                    <span>View Candidate</span>
                  </Button>

                  {/* Reschedule Round Shortcut */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 gap-1 font-medium bg-background hover:bg-secondary border-border"
                    onClick={() => handleOpenCandidate(interview.applicationId, 'rounds')}
                    title="Reschedule interview round in candidate assessment stages"
                  >
                    <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                    <span>Reschedule</span>
                  </Button>

                  {/* Cancel Interview (HR and Admins only) */}
                  {canCancel && interview.status !== 'cancelled' && (
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-xs h-7 gap-1 font-medium text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/20"
                      onClick={() => {
                        setInterviewToCancel(interview);
                        setCancelReason('');
                        setCancelError(null);
                      }}
                      title="Cancel this scheduled interview (HR & Admins only)"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Cancel</span>
                    </Button>
                  )}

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

                  {/* 1-Click Calendar Links Dialog Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 gap-1"
                    disabled={loadingLinksId === interview.id}
                    onClick={() => handleOpenCalendarLinks(interview.id)}
                    title="View 1-click Google / Outlook calendar add links"
                  >
                    {loadingLinksId === interview.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Calendar className="w-3 h-3 text-muted-foreground" />
                    )}
                    Links
                  </Button>

                  {/* Sync Calendar Button */}
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 gap-1"
                    disabled={syncingId === interview.id}
                    onClick={() => handleSyncCalendar(interview.id)}
                    title="Sync with connected Google / Outlook provider"
                  >
                    <RefreshCw
                      className={`w-3 h-3 ${syncingId === interview.id ? 'animate-spin' : ''
                        }`}
                    />
                    Sync
                  </Button>

                  {/* Cancel Synced Event Button (if synced and not interviewer) */}
                  {!isInterviewer && interview.calendarSyncStatus === 'synced' && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-muted-foreground hover:text-destructive"
                      disabled={cancellingId === interview.id}
                      onClick={() => setCancelCalendarId(interview.id)}
                      title="Cancel synced calendar event"
                    >
                      {cancellingId === interview.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <CalendarX className="w-3.5 h-3.5" />
                      )}
                    </Button>
                  )}

                  {/* Download ICS File with dynamic URL */}
                  <a
                    href={interviewApi.getIcsExportUrl(interview.id)}
                    download
                    className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium border border-border rounded-md hover:bg-muted text-foreground transition-colors h-7"
                    title="Download .ics iCalendar file"
                  >
                    <Download className="w-3 h-3 text-muted-foreground" />
                    ICS
                  </a>

                  {/* Scorecard / Feedback */}
                  {(!isInterviewer ||
                    (myInterviewer && interview.interviewerId === myInterviewer.id) ||
                    (user?.email &&
                      interview.interviewer?.email &&
                      interview.interviewer.email.toLowerCase() === user.email.toLowerCase())) && (
                      <Button
                        variant="secondary"
                        size="sm"
                        className="text-xs h-7 gap-1"
                        onClick={() => handleOpenFeedback(interview)}
                      >
                        <MessageSquare className="w-3 h-3" />
                        {interview.score ? 'Edit Score' : 'Scorecard'}
                      </Button>
                    )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pagination Controls Bar */}
      {pagination && pagination.total > 0 && (
        <div className="shrink-0 pt-3 pb-1 border-t border-border/60 bg-background/95 backdrop-blur z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>
              Showing {(page - 1) * limit + 1} to{' '}
              {Math.min(page * limit, pagination.total)} of {pagination.total} interviews
            </span>
            <span className="text-border">|</span>
            <div className="flex items-center gap-1">
              <span>Per page:</span>
              <select
                className="h-7 text-xs rounded border border-input bg-card px-1.5 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                value={limit}
                onChange={(e) => {
                  setLimit(Number(e.target.value));
                  setPage(1);
                }}
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={!pagination.hasPrevPage}
              className="h-7 px-2.5 gap-1 text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              Previous
            </Button>

            {/* Page number buttons */}
            <div className="flex items-center gap-1 px-1">
              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1)
                .filter(
                  (p) => p === 1 || p === pagination.totalPages || Math.abs(p - page) <= 1
                )
                .map((p, idx, arr) => {
                  const prev = arr[idx - 1];
                  const hasGap = prev && p - prev > 1;
                  return (
                    <React.Fragment key={p}>
                      {hasGap && <span className="px-1 text-muted-foreground">...</span>}
                      <button
                        type="button"
                        onClick={() => setPage(p)}
                        className={`w-7 h-7 rounded text-xs font-medium transition-colors ${p === page
                          ? 'bg-primary text-primary-foreground font-semibold'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted'
                          }`}
                      >
                        {p}
                      </button>
                    </React.Fragment>
                  );
                })}
            </div>

            <Button
              variant="outline"
              size="xs"
              onClick={() => setPage((p) => p + 1)}
              disabled={!pagination.hasNextPage}
              className="h-7 px-2.5 gap-1 text-xs"
            >
              Next
              <ChevronRight className="w-3.5 h-3.5" />
            </Button>
          </div>
        </div>
      )}

      {/* 1-Click Calendar Links Dialog */}
      <Dialog open={calendarLinksModalOpen} onOpenChange={setCalendarLinksModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Add to Calendar</DialogTitle>
            <p className="text-xs text-muted-foreground">
              Add this interview event directly to your preferred calendar platform.
            </p>
          </DialogHeader>

          {calendarLinksData && (
            <div className="space-y-3 pt-1">
              <div className="p-3 rounded-lg border border-border bg-muted/20 space-y-2 text-xs">
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Scheduled Time:</span>
                  <span className="font-medium text-foreground">
                    {new Date(calendarLinksData.scheduledAt).toLocaleString()}
                  </span>
                </div>
                <div className="flex items-center justify-between text-muted-foreground">
                  <span>Duration:</span>
                  <span className="font-medium text-foreground">
                    {calendarLinksData.durationMinutes} minutes
                  </span>
                </div>
                {calendarLinksData.meetingLink && (
                  <div className="flex items-center justify-between text-muted-foreground">
                    <span>Meeting Room:</span>
                    <button
                      type="button"
                      onClick={() =>
                        copyToClipboard(calendarLinksData.meetingLink, 'meeting')
                      }
                      className="inline-flex items-center gap-1 text-primary hover:underline font-mono text-[11px]"
                    >
                      {copiedKey === 'meeting' ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-600" /> Copied
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" /> Copy URL
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-2 pt-1">
                <span className="text-xs font-medium text-foreground block">
                  1-Click Web Calendar Links
                </span>

                {calendarLinksData.webLinks?.googleAddUrl && (
                  <a
                    href={calendarLinksData.webLinks.googleAddUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-between p-2.5 rounded-md border border-border bg-card hover:bg-muted/40 transition-colors text-xs font-medium text-foreground"
                  >
                    <span className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-blue-500" />
                      Add to Google Calendar
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </a>
                )}

                {calendarLinksData.webLinks?.outlookAddUrl && (
                  <a
                    href={calendarLinksData.webLinks.outlookAddUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-between p-2.5 rounded-md border border-border bg-card hover:bg-muted/40 transition-colors text-xs font-medium text-foreground"
                  >
                    <span className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-sky-600" />
                      Add to Outlook.com (Web)
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </a>
                )}

                {calendarLinksData.webLinks?.office365AddUrl && (
                  <a
                    href={calendarLinksData.webLinks.office365AddUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full flex items-center justify-between p-2.5 rounded-md border border-border bg-card hover:bg-muted/40 transition-colors text-xs font-medium text-foreground"
                  >
                    <span className="flex items-center gap-2">
                      <Calendar className="w-4 h-4 text-indigo-600" />
                      Add to Microsoft 365 / Corporate Outlook
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-muted-foreground" />
                  </a>
                )}

                <a
                  href={interviewApi.getIcsExportUrl(calendarLinksData.interviewId)}
                  download
                  className="w-full flex items-center justify-between p-2.5 rounded-md border border-border bg-card hover:bg-muted/40 transition-colors text-xs font-medium text-foreground"
                >
                  <span className="flex items-center gap-2">
                    <Download className="w-4 h-4 text-muted-foreground" />
                    Download Apple Calendar / ICS file
                  </span>
                  <Download className="w-3.5 h-3.5 text-muted-foreground" />
                </a>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCalendarLinksModalOpen(false)}
            >
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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

          {/* External Evaluator Token & Feedback URL badge (if available) */}
          {selectedInterview?.feedbackUrl && (
            <div className="p-2.5 rounded-md bg-secondary/50 border border-border flex items-center justify-between gap-2 text-xs">
              <span className="text-muted-foreground text-[11px] truncate">
                External Evaluator Link available
              </span>
              <button
                type="button"
                onClick={() =>
                  copyToClipboard(selectedInterview.feedbackUrl!, 'feedbackUrl')
                }
                className="shrink-0 inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
              >
                {copiedKey === 'feedbackUrl' ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-600" /> Copied Link
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" /> Copy Evaluator Link
                  </>
                )}
              </button>
            </div>
          )}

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

      {/* Cancel Calendar Event Confirmation Dialog */}
      <ConfirmDialog
        open={!!cancelCalendarId}
        onOpenChange={(open) => !open && setCancelCalendarId(null)}
        title="Cancel Calendar Event"
        description="Are you sure you want to cancel the synced calendar event for this interview? This will remove the event from Google Calendar / Outlook for all attendees."
        confirmText="Cancel Event"
        variant="danger"
        loading={cancellingId !== null}
        onConfirm={handleConfirmCancelCalendar}
      />

      {/* Cancel Interview Confirmation Dialog (HR & Admins only) */}
      <Dialog
        open={!!interviewToCancel}
        onOpenChange={(open) => {
          if (!open) {
            setInterviewToCancel(null);
            setCancelReason('');
            setCancelError(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2 text-base">
              <AlertTriangle className="w-4 h-4" />
              Cancel Interview
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Are you sure you want to cancel this interview? This will mark the round as cancelled and remove any synced calendar appointments.
            </p>
          </DialogHeader>

          {cancelError && (
            <div className="p-3 rounded-md bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{cancelError}</span>
            </div>
          )}

          {interviewToCancel && (
            <div className="p-3 rounded-lg bg-muted/40 border border-border/60 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Candidate:</span>
                <span className="font-medium text-foreground">
                  {interviewToCancel.candidate?.name || interviewToCancel.candidateName || `Candidate #${interviewToCancel.applicationId}`}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Round:</span>
                <span className="font-medium text-foreground">
                  Round {interviewToCancel.roundNumber} {interviewToCancel.jobTitle ? `• ${interviewToCancel.jobTitle}` : ''}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Scheduled Time:</span>
                <span className="font-medium text-foreground">
                  {new Date(interviewToCancel.scheduledAt).toLocaleString(undefined, {
                    month: 'short',
                    day: 'numeric',
                    year: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Interviewer:</span>
                <span className="font-medium text-foreground">
                  {interviewToCancel.interviewerName || `Interviewer #${interviewToCancel.interviewerId}`}
                </span>
              </div>
            </div>
          )}

          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-medium text-foreground block">
              Cancellation Reason (Optional)
            </label>
            <Input
              placeholder="e.g. Candidate requested reschedule, Position closed..."
              value={cancelReason}
              onChange={(e) => setCancelReason(e.target.value)}
              className="text-xs"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setInterviewToCancel(null);
                setCancelReason('');
                setCancelError(null);
              }}
              disabled={cancelling}
            >
              Keep Interview
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              disabled={cancelling}
              onClick={handleConfirmCancelInterview}
              className="gap-1.5"
            >
              {cancelling ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Cancelling...</span>
                </>
              ) : (
                <>
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Cancel Interview</span>
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Candidate Profile, Rounds & Evaluation Drawer/Modal */}
      <CandidateDetailDialog
        applicationId={selectedCandidateId}
        open={!!selectedCandidateId}
        onOpenChange={(open) => !open && setSelectedCandidateId(null)}
        onUpdated={fetchInterviews}
        initialTab={candidateModalTab}
      />
    </div>
  );
};
