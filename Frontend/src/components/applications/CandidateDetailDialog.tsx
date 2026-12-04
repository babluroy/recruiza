import React, { useEffect, useMemo, useState } from 'react';
import { applicationApi } from '../../api/application.api';
import { interviewerApi } from '../../api/interviewer.api';
import {
  JobApplication,
  ApplicationInterviewRound,
  ApplicationStatus,
  InterviewStatus,
  InterviewResult,
  InterviewScore,
  Interviewer,
} from '../../types';
import { StatusBadge } from '../shared/StatusBadge';
import { extractArray, formatToLocalDatetimeInput } from '../../lib/utils';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../ui/dialog';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../ui/tabs';
import { CandidateDetailSkeleton } from '../shared/SkeletonLoaders';
import { useOrgStore } from '../../store/orgStore';
import { useAuthStore } from '../../store/authStore';
import { UsersRoundCollaboration } from '@/components/icons';
import {
  FileText,
  CheckCircle2,
  XCircle,
  Clock,
  ExternalLink,
  ChevronRight,
  User,
  MapPin,
  Briefcase,
  DollarSign,
  Pencil,
  Trash2,
  Plus,
  Calendar,
  AlertTriangle,
  Loader2,
  Video,
  Award,
  MessageSquare,
} from 'lucide-react';

interface CandidateDetailDialogProps {
  applicationId: number | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onUpdated?: (updatedCandidate?: JobApplication) => void;
  initialTab?: 'profile' | 'rounds' | 'decision';
}

export const CandidateDetailDialog: React.FC<CandidateDetailDialogProps> = ({
  applicationId,
  open,
  onOpenChange,
  onUpdated,
  initialTab = 'profile',
}) => {
  const { currentOrg } = useOrgStore();
  const { user } = useAuthStore();
  const isInterviewer = currentOrg?.role === 'member';
  const [myInterviewer, setMyInterviewer] = useState<Interviewer | null>(null);

  const [activeTab, setActiveTab] = useState<'profile' | 'rounds' | 'decision'>(
    isInterviewer ? 'rounds' : initialTab
  );
  const [candidate, setCandidate] = useState<JobApplication | null>(null);
  const [rounds, setRounds] = useState<ApplicationInterviewRound[]>([]);
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  // Edit Candidate Profile State
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editExp, setEditExp] = useState('');
  const [editCurSalary, setEditCurSalary] = useState('');
  const [editExpSalary, setEditExpSalary] = useState('');
  const [editLinkedin, setEditLinkedin] = useState('');
  const [editPortfolio, setEditPortfolio] = useState('');
  const [savingProfile, setSavingProfile] = useState(false);

  // Add Round Modal State
  const [isAddRoundOpen, setIsAddRoundOpen] = useState(false);
  const [newRoundNumber, setNewRoundNumber] = useState<number>(1);
  const [newRoundName, setNewRoundName] = useState('');
  const [newInterviewerId, setNewInterviewerId] = useState<number | undefined>();
  const [newRoundStatus, setNewRoundStatus] = useState<InterviewStatus>('scheduled');
  const [newScheduledAt, setNewScheduledAt] = useState('');
  const [addingRound, setAddingRound] = useState(false);

  // Reschedule Round Modal State
  const [reschedulingRound, setReschedulingRound] = useState<ApplicationInterviewRound | null>(null);
  const [rescheduleScheduledAt, setRescheduleScheduledAt] = useState('');
  const [rescheduleInterviewerId, setRescheduleInterviewerId] = useState<number | undefined>();
  const [rescheduleStatus, setRescheduleStatus] = useState<InterviewStatus>('scheduled');
  const [savingReschedule, setSavingReschedule] = useState(false);

  // Score & Evaluate Round Modal State
  const [scoringRound, setScoringRound] = useState<ApplicationInterviewRound | null>(null);
  const [roundScore, setRoundScore] = useState<InterviewScore | ''>('');
  const [roundResult, setRoundResult] = useState<InterviewResult>('passed');
  const [roundStatus, setRoundStatus] = useState<InterviewStatus>('completed');
  const [roundFeedback, setRoundFeedback] = useState('');
  const [roundInterviewerId, setRoundInterviewerId] = useState<number | undefined>();
  const [savingScore, setSavingScore] = useState(false);

  // Finalize Decision State
  const [decision, setDecision] = useState<'selected' | 'offered' | 'hired' | 'rejected'>('selected');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  // Delete State
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletingRoundId, setDeletingRoundId] = useState<number | null>(null);
  const [roundToDeleteId, setRoundToDeleteId] = useState<number | null>(null);
  const [isDeleteAppConfirmOpen, setIsDeleteAppConfirmOpen] = useState(false);

  // Determine if next round is pending to be scheduled (should NOT appear if next round is scheduled, even if next-to-next round is not)
  const isInterviewSchedulingPending = useMemo(() => {
    if (!candidate) return false;
    if (
      ['offered', 'hired', 'rejected', 'ai_rejected', 'in_review'].includes(candidate.status) ||
      candidate.decidedAt
    ) {
      return false;
    }
    if (!['interviewing', 'ai_accepted', 'accepted'].includes(candidate.status)) {
      return false;
    }

    // If rounds have not been loaded or empty yet, fall back to candidate flag
    if (!rounds || rounds.length === 0) {
      return candidate.isInterviewSchedulingPending ?? true;
    }

    // If any round has failed or been rejected, interview pipeline is not pending scheduling
    const hasFailedRound = rounds.some((r) => r.result === 'failed' || r.result === 'rejected');
    if (hasFailedRound) {
      return false;
    }

    // Find the next round: first round (by roundNumber ASC) where result is not 'passed' and not 'skipped'
    const sortedRounds = [...rounds].sort((a, b) => a.roundNumber - b.roundNumber);
    const nextRound = sortedRounds.find((r) => r.result !== 'passed' && r.result !== 'skipped');

    // If all rounds are completed/passed/skipped, no round is pending to be scheduled
    if (!nextRound) {
      return false;
    }

    // The next round is pending to be scheduled if it is NOT scheduled
    const isNextRoundScheduled =
      (nextRound.status === 'scheduled' || nextRound.status === 'in_progress') &&
      Boolean(nextRound.scheduledAt);

    return !isNextRoundScheduled;
  }, [candidate, rounds]);

  // Determine which round is pending scheduling
  const pendingRoundNumber = useMemo(() => {
    if (!candidate) return 1;
    if (rounds && rounds.length > 0) {
      const sortedRounds = [...rounds].sort((a, b) => a.roundNumber - b.roundNumber);
      const nextRound = sortedRounds.find((r) => r.result !== 'passed' && r.result !== 'skipped');
      if (nextRound) return nextRound.roundNumber;
    }
    return candidate.currentRoundNumber || 1;
  }, [candidate, rounds]);

  const fetchApplicationDetails = async (id: number): Promise<JobApplication | null> => {
    try {
      setLoading(true);
      setError(null);
      let loadedApp: JobApplication | null = null;
      const [appRes, roundsRes, intRes] = await Promise.allSettled([
        applicationApi.getById(id),
        applicationApi.getRounds(id),
        interviewerApi.getAll(),
      ]);

      if (appRes.status === 'fulfilled') {
        const raw = appRes.value.data as any;
        const appData = raw?.data || raw;
        loadedApp = appData;
        setCandidate(appData);
        // Pre-fill edit fields
        setEditName(appData.name || '');
        setEditEmail(appData.email || '');
        setEditPhone(appData.phone || '');
        setEditCity(appData.currentCity || '');
        setEditExp(appData.experienceYears || '');
        setEditCurSalary(appData.currentSalary || '');
        setEditExpSalary(appData.expectedSalary || '');
        setEditLinkedin(appData.linkedinUrl || '');
        setEditPortfolio(appData.portfolioUrl || '');

        // Pre-fill existing final decision notes and decision status if available
        setDecisionNotes(appData.finalDecisionNotes || '');
        if (appData.status === 'hired') {
          setDecision('hired');
        } else if (appData.status === 'rejected' || appData.status === 'ai_rejected') {
          setDecision('rejected');
        } else if (appData.status === 'offered' || appData.status === 'accepted') {
          setDecision('selected');
        }
      } else {
        setError('Failed to load candidate application details');
      }

      if (roundsRes.status === 'fulfilled') {
        const rawRounds = roundsRes.value.data as any;
        const roundsList = rawRounds?.data || rawRounds;
        setRounds(Array.isArray(roundsList) ? roundsList : []);
        setNewRoundNumber((Array.isArray(roundsList) ? roundsList.length : 0) + 1);
      }

      if (intRes.status === 'fulfilled') {
        setInterviewers(extractArray<Interviewer>(intRes.value.data, 'interviewers'));
      }
      return loadedApp;
    } catch (err: any) {
      console.error('Error fetching candidate details', err);
      setError(err.message || 'Failed to load candidate');
      return null;
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && isInterviewer) {
      interviewerApi
        .getMe()
        .then((res) => {
          const data = (res.data as any)?.data || res.data;
          if (data) setMyInterviewer(data);
        })
        .catch(() => { });
    }
  }, [open, isInterviewer]);

  useEffect(() => {
    if (open && applicationId) {
      setActiveTab(isInterviewer ? 'rounds' : (initialTab || 'profile'));
      setIsEditingProfile(false);
      fetchApplicationDetails(applicationId);
    } else if (!open) {
      setCandidate(null);
      setDecisionNotes('');
      setDecision('selected');
      setError(null);
      setSuccessMessage(null);
    }
  }, [open, applicationId, initialTab, isInterviewer]);

  useEffect(() => {
    if (candidate) {
      if (candidate.finalDecisionNotes) {
        setDecisionNotes(candidate.finalDecisionNotes);
      }
      if (candidate.status === 'hired') {
        setDecision('hired');
      } else if (candidate.status === 'rejected' || candidate.status === 'ai_rejected') {
        setDecision('rejected');
      } else if (candidate.status === 'offered' || candidate.status === 'accepted') {
        setDecision('selected');
      }
    }
  }, [candidate?.id, candidate?.finalDecisionNotes, candidate?.status]);

  // Handle Candidate Details Update
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate) return;
    try {
      setSavingProfile(true);
      setError(null);
      const res = await applicationApi.update(candidate.id, {
        name: editName.trim(),
        email: editEmail.trim().toLowerCase(),
        phone: editPhone.trim() || undefined,
        currentCity: editCity.trim() || undefined,
        experienceYears: editExp.trim() || undefined,
        currentSalary: editCurSalary.trim() || undefined,
        expectedSalary: editExpSalary.trim() || undefined,
        linkedinUrl: editLinkedin.trim() || undefined,
        portfolioUrl: editPortfolio.trim() || undefined,
      });

      const updated = (res.data as any)?.data || (res.data as any) || res;
      const mergedUpdated = { ...candidate, ...updated };
      setCandidate(mergedUpdated);
      setIsEditingProfile(false);
      onUpdated?.(mergedUpdated);
    } catch (err: any) {
      console.error('Failed to update candidate', err);
      setError(err.response?.data?.message || err.message || 'Failed to update candidate profile');
    } finally {
      setSavingProfile(false);
    }
  };

  // Handle Quick Status Change
  const handleStatusChange = async (newStatus: ApplicationStatus) => {
    if (!candidate) return;
    try {
      setLoading(true);
      setError(null);
      setSuccessMessage(null);
      await applicationApi.updateStatus(candidate.id, newStatus);
      const updatedApp = await fetchApplicationDetails(candidate.id);
      onUpdated?.(updatedApp ?? undefined);
      setSuccessMessage(`Status updated to ${newStatus.replace(/_/g, ' ')}.`);
      setTimeout(() => setSuccessMessage(null), 3000);
    } catch (err: any) {
      console.error('Failed to change status', err);
      setError(err.response?.data?.message || err.message || 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  // Handle Add Interview Round
  const handleAddRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate) return;
    if (!newScheduledAt || !newScheduledAt.trim()) {
      setError('Scheduled Date & Time is mandatory.');
      return;
    }
    try {
      setAddingRound(true);
      setError(null);
      await applicationApi.createRound(candidate.id, {
        roundNumber: Number(newRoundNumber),
        name: newRoundName.trim() || `Round ${newRoundNumber}`,
        interviewerId: newInterviewerId ? Number(newInterviewerId) : null,
        status: newRoundStatus,
        scheduledAt: new Date(newScheduledAt).toISOString(),
      });
      setIsAddRoundOpen(false);
      setNewRoundName('');
      setNewScheduledAt('');
      setNewRoundStatus('scheduled');
      const updatedApp = await fetchApplicationDetails(candidate.id);
      onUpdated?.(updatedApp ?? undefined);
    } catch (err: any) {
      console.error('Failed to add round', err);
      setError(err.response?.data?.message || err.message || 'Failed to add interview round');
    } finally {
      setAddingRound(false);
    }
  };

  // Handle Open Reschedule Modal (strictly schedule details; does NOT touch score, result, or feedback)
  const handleOpenRescheduleRound = (round: ApplicationInterviewRound) => {
    setReschedulingRound(round);
    setRescheduleScheduledAt(formatToLocalDatetimeInput(round.scheduledAt));
    setRescheduleInterviewerId(round.interviewerId || undefined);
    setRescheduleStatus(round.status === 'cancelled' ? 'cancelled' : 'scheduled');
  };

  // Handle Save Reschedule (strictly updates scheduling details without modifying score or evaluation)
  const handleSaveReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate || !reschedulingRound) return;
    if (!rescheduleScheduledAt || !rescheduleScheduledAt.trim()) {
      setError('Scheduled Date & Time is mandatory.');
      return;
    }
    try {
      setSavingReschedule(true);
      setError(null);
      await applicationApi.updateRound(candidate.id, reschedulingRound.id, {
        scheduledAt: rescheduleScheduledAt ? new Date(rescheduleScheduledAt).toISOString() : null,
        interviewerId: rescheduleInterviewerId ? Number(rescheduleInterviewerId) : null,
        status: rescheduleStatus,
        // Crucial: Only update schedule/interviewer/status. DO NOT send score, result, feedback, or completedAt!
      });

      setReschedulingRound(null);
      const updatedApp = await fetchApplicationDetails(candidate.id);
      onUpdated?.(updatedApp ?? undefined);
    } catch (err: any) {
      console.error('Failed to reschedule round', err);
      setError(err.response?.data?.message || err.message || 'Failed to reschedule interview round');
    } finally {
      setSavingReschedule(false);
    }
  };

  // Handle Open Score Round Modal (strictly evaluation & scoring without modifying schedule date)
  const handleOpenScoreRound = async (round: ApplicationInterviewRound) => {
    try {
      if (candidate) {
        const singleRes = await applicationApi.getRoundById(candidate.id, round.id);
        const freshRound = (singleRes.data as any) || singleRes || round;
        setScoringRound(freshRound);
        setRoundScore((freshRound.score as InterviewScore) || '');
        setRoundResult(freshRound.result && freshRound.result !== 'pending' ? freshRound.result : 'passed');
        setRoundStatus(freshRound.status === 'completed' ? 'completed' : 'completed');
        setRoundFeedback(freshRound.feedback || '');
        setRoundInterviewerId(freshRound.interviewerId || undefined);
        return;
      }
    } catch (err) {
      console.warn('Could not fetch round by id, using cached', err);
    }
    setScoringRound(round);
    setRoundScore((round.score as InterviewScore) || '');
    setRoundResult(round.result && round.result !== 'pending' ? round.result : 'passed');
    setRoundStatus(round.status || 'completed');
    setRoundFeedback(round.feedback || '');
    setRoundInterviewerId(round.interviewerId || undefined);
  };

  // Handle Save Score Round
  const handleSaveScore = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate || !scoringRound) return;
    try {
      setSavingScore(true);
      setError(null);
      const finalResult = (!roundResult || roundResult === 'pending') ? (roundScore === 'Poor' ? 'failed' : 'passed') : roundResult;
      await applicationApi.updateRound(candidate.id, scoringRound.id, {
        score: roundScore ? (roundScore as InterviewScore) : null,
        result: finalResult,
        status: roundStatus,
        feedback: roundFeedback.trim() || null,
        ...(isInterviewer ? {} : { interviewerId: roundInterviewerId ? Number(roundInterviewerId) : null }),
        completedAt: roundStatus === 'completed' ? (scoringRound.completedAt || new Date().toISOString()) : null,
        // Crucial: DO NOT send scheduledAt!
      });

      setScoringRound(null);
      const updatedApp = await fetchApplicationDetails(candidate.id);
      onUpdated?.(updatedApp ?? undefined);
    } catch (err: any) {
      console.error('Failed to update round score', err);
      setError(err.response?.data?.message || err.message || 'Failed to update interview evaluation');
    } finally {
      setSavingScore(false);
    }
  };

  // Handle Delete Round
  const handleConfirmDeleteRound = async () => {
    if (!candidate || !roundToDeleteId) return;
    try {
      setDeletingRoundId(roundToDeleteId);
      await applicationApi.deleteRound(candidate.id, roundToDeleteId);
      setRoundToDeleteId(null);
      const updatedApp = await fetchApplicationDetails(candidate.id);
      onUpdated?.(updatedApp ?? undefined);
    } catch (err: any) {
      console.error('Failed to delete round', err);
      setError(err.response?.data?.message || err.message || 'Failed to delete interview round');
    } finally {
      setDeletingRoundId(null);
    }
  };

  // Handle Finalize Decision
  const handleFinalizeDecision = async () => {
    if (!candidate) return;
    try {
      setSubmittingDecision(true);
      setError(null);
      setSuccessMessage(null);
      const res = await applicationApi.finalizeDecision(candidate.id, {
        decision,
        notes: decisionNotes.trim() || undefined,
      });
      const resData = (res.data as any)?.data || (res.data as any);
      const finalizedApp = resData?.application
        ? { ...candidate, ...resData.application }
        : undefined;

      setDecisionNotes('');
      onUpdated?.(finalizedApp);
      onOpenChange(false);
    } catch (err: any) {
      console.error('Failed to finalize decision', err);
      setError(err.response?.data?.message || err.message || 'Failed to finalize candidate decision');
    } finally {
      setSubmittingDecision(false);
    }
  };

  // Handle Delete Candidate Application
  const handleConfirmDeleteApplication = async () => {
    if (!candidate) return;
    try {
      setIsDeleting(true);
      await applicationApi.delete(candidate.id);
      setIsDeleteAppConfirmOpen(false);
      onOpenChange(false);
      onUpdated?.();
    } catch (err: any) {
      console.error('Failed to delete application', err);
      setError(err.response?.data?.message || err.message || 'Failed to delete application');
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
        {loading && !candidate ? (
          <CandidateDetailSkeleton />
        ) : candidate ? (
          <>
            <DialogHeader>
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <DialogTitle className="text-base sm:text-lg flex items-center gap-2">
                    {candidate.name}
                    <code className="text-xs bg-muted text-muted-foreground px-1.5 py-0.5 rounded font-mono font-normal">
                      #{candidate.id}
                    </code>
                  </DialogTitle>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {candidate.jobTitle ? `Applied for ${candidate.jobTitle} • ` : ''}
                    Applied on{' '}
                    {new Date(candidate.createdAt).toLocaleDateString(undefined, {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })}
                  </p>
                </div>
                <div className="flex items-center gap-2 flex-wrap mt-5">
                  <StatusBadge status={candidate.status} />
                  {isInterviewSchedulingPending && (
                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25">
                      <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                      Interview Scheduling Pending (R{pendingRoundNumber})
                    </span>
                  )}
                </div>
              </div>
            </DialogHeader>

            {error && (
              <div className="p-3 rounded-md bg-destructive/10 border border-destructive/30 flex items-start gap-2 text-xs text-destructive">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {successMessage && (
              <div className="p-3 rounded-md bg-emerald-500/10 border border-emerald-500/30 flex items-start gap-2 text-xs text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Navigation Tabs */}
            <Tabs
              value={isInterviewer ? 'rounds' : activeTab}
              onValueChange={(val) => {
                if (isInterviewer) return;
                setActiveTab(val as any);
              }}
              className="w-full"
            >
              <TabsList className={isInterviewer ? 'grid grid-cols-1 w-full' : 'grid grid-cols-3 w-full'}>
                {!isInterviewer && (
                  <TabsTrigger value="profile" className="text-xs">
                    Candidate Profile
                  </TabsTrigger>
                )}
                <TabsTrigger value="rounds" className="text-xs flex items-center justify-center gap-1.5">
                  Interview Pipeline ({rounds.length})
                </TabsTrigger>
                {!isInterviewer && (
                  <TabsTrigger value="decision" className="text-xs">
                    Evaluation & Decision
                  </TabsTrigger>
                )}
              </TabsList>

              {/* TAB 1: CANDIDATE PROFILE */}
              {!isInterviewer && (
                <TabsContent value="profile" className="space-y-4 pt-1">
                  {/* AI Screening Banner */}
                  {candidate.aiMatchScore !== null && candidate.aiMatchScore !== undefined && (
                    <div className="p-3.5 rounded-lg bg-muted/30 border border-border space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2 font-medium text-xs text-foreground">
                          <UsersRoundCollaboration className="w-3.5 h-3.5 text-primary" />
                          <span>AI Screening Evaluation</span>
                        </div>
                        <span className="text-xs font-semibold px-2 py-0.5 rounded border border-primary/20 bg-primary/10 text-primary dark:text-white tabular-nums">
                          {candidate.aiMatchScore}/10 Fit Score
                        </span>
                      </div>
                      {candidate.aiScreeningSummary && (
                        <p className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
                          {candidate.aiScreeningSummary}
                        </p>
                      )}
                    </div>
                  )}

                  {/* Profile Information View or Edit Form */}
                  <div className="rounded-lg border border-border bg-card p-4 space-y-4">
                    <div className="flex items-center justify-between border-b border-border/60 pb-2">
                      <h3 className="text-xs font-semibold tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <User className="w-3.5 h-3.5 text-primary" />
                        Candidate Details
                      </h3>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => setIsEditingProfile(!isEditingProfile)}
                        className="text-xs h-7 gap-1"
                      >
                        <Pencil className="w-3 h-3" />
                        {isEditingProfile ? 'Cancel Edit' : 'Edit Profile'}
                      </Button>
                    </div>

                    {isEditingProfile ? (
                      <form onSubmit={handleSaveProfile} className="space-y-3 text-xs">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">Full Name</label>
                            <Input
                              value={editName}
                              onChange={(e) => setEditName(e.target.value)}
                              className="h-8 text-xs"
                              required
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">Email</label>
                            <Input
                              type="email"
                              value={editEmail}
                              onChange={(e) => setEditEmail(e.target.value)}
                              className="h-8 text-xs"
                              required
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">Phone</label>
                            <Input
                              value={editPhone}
                              onChange={(e) => setEditPhone(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">City / Location</label>
                            <Input
                              value={editCity}
                              onChange={(e) => setEditCity(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">Experience (Years)</label>
                            <Input
                              value={editExp}
                              onChange={(e) => setEditExp(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">Current Salary</label>
                            <Input
                              value={editCurSalary}
                              onChange={(e) => setEditCurSalary(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">Expected Salary</label>
                            <Input
                              value={editExpSalary}
                              onChange={(e) => setEditExpSalary(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1">
                            <label className="text-[11px] font-medium text-foreground">LinkedIn URL</label>
                            <Input
                              value={editLinkedin}
                              onChange={(e) => setEditLinkedin(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>

                          <div className="space-y-1 sm:col-span-2">
                            <label className="text-[11px] font-medium text-foreground">Portfolio URL</label>
                            <Input
                              value={editPortfolio}
                              onChange={(e) => setEditPortfolio(e.target.value)}
                              className="h-8 text-xs"
                            />
                          </div>
                        </div>

                        <div className="flex justify-end gap-2 pt-2 border-t border-border">
                          <Button
                            type="button"
                            variant="ghost"
                            size="xs"
                            onClick={() => setIsEditingProfile(false)}
                          >
                            Cancel
                          </Button>
                          <Button
                            type="submit"
                            size="xs"
                            disabled={savingProfile}
                            className="gap-1 bg-primary text-primary-foreground"
                          >
                            {savingProfile && <Loader2 className="w-3 h-3 animate-spin" />}
                            Save Changes
                          </Button>
                        </div>
                      </form>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                        <div className="p-2.5 rounded bg-muted/20 border border-border/50">
                          <span className="text-[11px] text-muted-foreground block mb-0.5">Contact</span>
                          <div className="font-medium text-foreground">{candidate.email}</div>
                          <div className="text-muted-foreground text-[11px]">{candidate.phone || 'No phone'}</div>
                        </div>

                        <div className="p-2.5 rounded bg-muted/20 border border-border/50">
                          <span className="text-[11px] text-muted-foreground block mb-0.5">Location & Exp</span>
                          <div className="font-medium text-foreground">
                            {candidate.experienceYears ? `${candidate.experienceYears} Years Exp` : 'Exp not specified'}
                          </div>
                          <div className="text-muted-foreground text-[11px]">
                            {candidate.currentCity || 'Location not specified'}
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-muted/20 border border-border/50">
                          <span className="text-[11px] text-muted-foreground block mb-0.5">Compensation</span>
                          <div className="font-medium text-foreground">
                            Expected: {candidate.expectedSalary || 'Negotiable'}
                          </div>
                          <div className="text-muted-foreground text-[11px]">
                            Current: {candidate.currentSalary || 'Not specified'}
                          </div>
                        </div>

                        <div className="p-2.5 rounded bg-muted/20 border border-border/50 flex items-center justify-between">
                          <div>
                            <span className="text-[11px] text-muted-foreground block mb-0.5">Resume</span>
                            <span className="font-medium text-foreground flex items-center gap-1.5">
                              <FileText className="w-3.5 h-3.5 text-primary" />
                              Original File
                            </span>
                          </div>
                          {candidate.resumeUrl ? (
                            <a
                              href={candidate.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-primary hover:underline text-xs flex items-center gap-1 font-medium px-2 py-1 rounded bg-muted hover:bg-muted/80"
                            >
                              Open <ExternalLink className="w-3 h-3" />
                            </a>
                          ) : (
                            <span className="text-muted-foreground text-[11px]">Not available</span>
                          )}
                        </div>

                        {(candidate.linkedinUrl || candidate.portfolioUrl) && (
                          <div className="sm:col-span-2 p-2.5 rounded bg-muted/20 border border-border/50 flex flex-wrap gap-4">
                            {candidate.linkedinUrl && (
                              <a
                                href={candidate.linkedinUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-xs flex items-center gap-1"
                              >
                                LinkedIn Profile <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                            {candidate.portfolioUrl && (
                              <a
                                href={candidate.portfolioUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline text-xs flex items-center gap-1"
                              >
                                Portfolio / GitHub <ExternalLink className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </TabsContent>
              )}

              {/* TAB 2: INTERVIEW PIPELINE ROUNDS */}
              <TabsContent value="rounds" className="space-y-4 pt-1">
                <div className="flex items-center justify-between pb-2 border-b border-border/60">
                  <div>
                    <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Interview Assessment Stages
                    </h3>
                    <p className="text-[11px] text-muted-foreground">
                      Structured interview rounds recorded for this candidate application.
                    </p>
                  </div>
                  {!isInterviewer && (
                    <Button
                      variant="default"
                      size="xs"
                      onClick={() => setIsAddRoundOpen(true)}
                      className="text-xs h-7 gap-1"
                    >
                      <Plus className="w-3 h-3" /> Add Stage Round
                    </Button>
                  )}
                </div>

                {rounds.length === 0 ? (
                  <div className="py-10 text-center text-xs text-muted-foreground border border-dashed border-border rounded-lg p-6 space-y-2">
                    <p>No interview rounds recorded for this application yet.</p>
                    <Button
                      variant="outline"
                      size="xs"
                      onClick={() => setIsAddRoundOpen(true)}
                      className="gap-1"
                    >
                      <Plus className="w-3 h-3" /> Create Round 1
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {rounds.map((round) => (
                      <div
                        key={round.id}
                        className="p-3.5 rounded-lg border border-border bg-card space-y-2.5 text-xs hover:border-zinc-400 dark:hover:border-zinc-700 transition-colors"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded bg-primary/10 text-primary font-semibold text-xs flex items-center justify-center">
                              {round.roundNumber}
                            </span>
                            <span className="font-semibold text-foreground">
                              {round.roundDetails?.name || `Round ${round.roundNumber}`}
                            </span>
                            <span className="text-[10px] capitalize px-2 py-0.5 rounded border border-border bg-secondary text-secondary-foreground">
                              {round.status}
                            </span>
                            <span
                              className={`text-[10px] capitalize px-2 py-0.5 rounded border ${round.result === 'passed'
                                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                                : round.result === 'failed' || round.result === 'rejected'
                                  ? 'border-red-500/30 bg-red-500/10 text-red-600 dark:text-red-400'
                                  : 'border-border bg-muted text-muted-foreground'
                                }`}
                            >
                              Result: {round.result}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5">
                            {!isInterviewer && (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => handleOpenRescheduleRound(round)}
                                className="text-xs h-7 gap-1"
                                title="Reschedule or update interview time"
                              >
                                <Calendar className="w-3 h-3 text-muted-foreground" />
                                {round.scheduledAt ? 'Reschedule' : 'Schedule'}
                              </Button>
                            )}

                            {(!isInterviewer ||
                              (myInterviewer && round.interviewerId === myInterviewer.id) ||
                              (user?.email &&
                                round.interviewer?.email &&
                                round.interviewer.email.toLowerCase() === user.email.toLowerCase())) ? (
                              <Button
                                variant="outline"
                                size="xs"
                                onClick={() => handleOpenScoreRound(round)}
                                className="text-xs h-7 gap-1"
                                title="Score round and enter evaluation feedback"
                              >
                                <Award className="w-3 h-3 text-primary" />
                                {round.score ? 'Update Score' : 'Score Round'}
                              </Button>
                            ) : (
                              <span className="text-[11px] text-muted-foreground italic px-2 py-0.5 rounded bg-muted/40 border border-border/40">
                                Assigned to {round.interviewer?.name || interviewers.find((i) => i.id === round.interviewerId)?.name || 'another interviewer'}
                              </span>
                            )}

                            {!isInterviewer && (
                              <Button
                                variant="ghost"
                                size="xs"
                                onClick={() => setRoundToDeleteId(round.id)}
                                disabled={deletingRoundId === round.id}
                                className="text-xs h-7 text-destructive hover:bg-destructive/10"
                                title="Delete interview round"
                              >
                                <Trash2 className="w-3 h-3" />
                              </Button>
                            )}
                          </div>
                        </div>

                        {/* Round details grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px] pt-1 border-t border-border/50 text-muted-foreground">
                          <div>
                            <span className="block text-muted-foreground/80">Interviewer</span>
                            <span className="font-medium text-foreground truncate block" title={round.interviewer?.name || interviewers.find((i) => i.id === round.interviewerId)?.name || 'Not assigned'}>
                              {round.interviewer?.name ||
                                interviewers.find((i) => i.id === round.interviewerId)?.name ||
                                'Not assigned'}
                            </span>
                          </div>

                          <div>
                            <span className="block text-muted-foreground/80">Scheduled</span>
                            <span className="font-medium text-foreground">
                              {round.scheduledAt
                                ? new Date(round.scheduledAt).toLocaleString([], {
                                  dateStyle: 'short',
                                  timeStyle: 'short',
                                })
                                : 'Not scheduled'}
                            </span>
                          </div>

                          <div>
                            <span className="block text-muted-foreground/80">Score</span>
                            <span className="font-semibold text-foreground">
                              {round.score || 'Ungraded'}
                            </span>
                          </div>

                          <div>
                            <span className="block text-muted-foreground/80">Meeting Link</span>
                            {round.meetingLink ? (
                              <a
                                href={round.meetingLink}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-primary hover:underline flex items-center gap-1 font-medium truncate"
                              >
                                Join Meeting <ExternalLink className="w-2.5 h-2.5" />
                              </a>
                            ) : (
                              <span>No link</span>
                            )}
                          </div>

                          <div>
                            <span className="block text-muted-foreground/80">Completed At</span>
                            <span className="font-medium text-foreground">
                              {round.completedAt
                                ? new Date(round.completedAt).toLocaleDateString()
                                : 'Pending'}
                            </span>
                          </div>
                        </div>

                        {round.feedback && (
                          <div className="p-2 rounded bg-muted/30 border border-border/40 text-[11px] text-foreground/90 space-y-0.5">
                            <span className="text-muted-foreground font-medium block">
                              Interviewer Feedback:
                            </span>
                            <p>{round.feedback}</p>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </TabsContent>

              {/* TAB 3: FINAL DECISION & ACTIONS */}
              {!isInterviewer && (
                <TabsContent value="decision" className="space-y-4 pt-1">
                  {/* Stage Quick Advance */}
                  <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                      Pipeline Progression
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleStatusChange('screening')}
                        disabled={loading || candidate.status === 'screening'}
                        className="text-xs"
                      >
                        Move to Screening
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleStatusChange('interviewing')}
                        disabled={loading || candidate.status === 'interviewing'}
                        className="text-xs"
                      >
                        Advance to Interviewing
                      </Button>
                      <Button
                        variant="outline"
                        size="xs"
                        onClick={() => handleStatusChange('in_review')}
                        disabled={loading || candidate.status === 'in_review'}
                        className="text-xs"
                      >
                        Set In Review
                      </Button>
                    </div>
                  </div>

                  {/* Final Decision Box */}
                  <div className="rounded-lg border border-border bg-card p-4 space-y-3">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                      <Award className="w-3.5 h-3.5 text-primary" />
                      Finalize Candidate Decision
                    </h4>

                    {candidate.decidedAt && (
                      <div className="p-2.5 rounded-md bg-muted/30 border border-border/60 text-xs flex items-center justify-between">
                        <div>
                          <span className="text-muted-foreground">Current Status: </span>
                          <span className="font-semibold capitalize text-foreground">{candidate.status}</span>
                          {candidate.decidedBy && (
                            <span className="text-muted-foreground text-[11px] block mt-0.5">
                              Decided by {candidate.decidedBy} on {new Date(candidate.decidedAt).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <StatusBadge status={candidate.status} />
                      </div>
                    )}

                    {rounds.some((r) => r.status !== 'completed' || !r.score) && (
                      <div className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-600 dark:text-amber-400 flex items-center gap-1.5">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>Some interview rounds are unscheduled or unscored. Finalizing will record the decision immediately.</span>
                      </div>
                    )}

                    <div className="space-y-2 pt-1">
                      <label className="text-xs font-medium text-foreground block">
                        Target Decision
                      </label>
                      <div className="grid grid-cols-3 gap-2">
                        <button
                          type="button"
                          onClick={() => setDecision('selected')}
                          className={`p-2 rounded-md border text-xs text-center font-medium transition-all ${decision === 'selected'
                            ? 'border-primary bg-primary/10 text-primary font-semibold shadow-sm'
                            : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
                            }`}
                        >
                          Offer / Selected
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecision('hired')}
                          className={`p-2 rounded-md border text-xs text-center font-medium transition-all ${decision === 'hired'
                            ? 'border-emerald-600 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 font-semibold shadow-sm'
                            : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
                            }`}
                        >
                          Direct Hire
                        </button>
                        <button
                          type="button"
                          onClick={() => setDecision('rejected')}
                          className={`p-2 rounded-md border text-xs text-center font-medium transition-all ${decision === 'rejected'
                            ? 'border-destructive bg-destructive/10 text-destructive font-semibold shadow-sm'
                            : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
                            }`}
                        >
                          Reject
                        </button>
                      </div>

                      <div className="space-y-1 pt-2">
                        <label className="text-xs font-medium text-foreground block">
                          Decision Notes & Rationale
                        </label>
                        <textarea
                          className="w-full h-20 p-2.5 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                          placeholder="Candidate passed technical evaluations with high domain knowledge..."
                          value={decisionNotes}
                          onChange={(e) => setDecisionNotes(e.target.value)}
                        />
                      </div>

                      <Button
                        onClick={handleFinalizeDecision}
                        disabled={submittingDecision}
                        size="sm"
                        className="text-xs w-full gap-1.5 mt-2"
                      >
                        {submittingDecision && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                        Finalize & Confirm Decision
                      </Button>
                    </div>
                  </div>

                  {/* Danger Zone */}
                  <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 space-y-2">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" />
                          Delete Candidate Application
                        </h4>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Permanently delete this applicant and their associated interview records.
                        </p>
                      </div>
                      <Button
                        variant="destructive"
                        size="xs"
                        onClick={() => setIsDeleteAppConfirmOpen(true)}
                        disabled={isDeleting}
                        className="text-xs"
                      >
                        {isDeleting ? <Loader2 className="w-3 h-3 animate-spin" /> : 'Delete'}
                      </Button>
                    </div>
                  </div>
                </TabsContent>
              )}
            </Tabs>

            <DialogFooter className="pt-2 border-t border-border">
              <Button variant="ghost" size="sm" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </DialogFooter>
          </>
        ) : null}
      </DialogContent>

      {/* SUB-MODAL: ADD INTERVIEW ROUND */}
      <Dialog open={isAddRoundOpen} onOpenChange={setIsAddRoundOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <Plus className="w-4 h-4 text-primary" />
              Add Interview Round
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleAddRound} className="space-y-3 text-xs pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Round Number</label>
                <Input
                  type="number"
                  min="1"
                  value={newRoundNumber}
                  onChange={(e) => setNewRoundNumber(Number(e.target.value))}
                  className="h-8 text-xs"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">
                  Status <span className="text-destructive">*</span>
                </label>
                <select
                  value={newRoundStatus}
                  onChange={(e) => setNewRoundStatus(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="scheduled">Scheduled</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Round Stage Name</label>
              <Input
                placeholder="e.g. Technical System Design"
                value={newRoundName}
                onChange={(e) => setNewRoundName(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Assign Interviewer</label>
              <select
                value={newInterviewerId || ''}
                onChange={(e) =>
                  setNewInterviewerId(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
              >
                {interviewers.map((int) => (
                  <option key={int.id} value={int.id}>
                    {int.name} ({int.roles.join(', ')})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">
                Scheduled Date & Time <span className="text-destructive">*</span>
              </label>
              <Input
                type="datetime-local"
                value={newScheduledAt}
                onChange={(e) => setNewScheduledAt(e.target.value)}
                className="h-8 text-xs"
                required
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setIsAddRoundOpen(false)}
              >
                Cancel
              </Button>
              <Button type="submit" size="xs" disabled={addingRound} className="gap-1">
                {addingRound && <Loader2 className="w-3 h-3 animate-spin" />}
                Create Round
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SUB-MODAL: RESCHEDULE INTERVIEW ROUND */}
      <Dialog
        open={!!reschedulingRound}
        onOpenChange={(open) => !open && setReschedulingRound(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <Calendar className="w-4 h-4 text-primary" />
              {reschedulingRound?.scheduledAt ? 'Reschedule Round' : 'Schedule Round'}{' '}
              {reschedulingRound?.roundNumber}:{' '}
              {reschedulingRound?.roundDetails?.name || `Round ${reschedulingRound?.roundNumber}`}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveReschedule} className="space-y-3.5 text-xs pt-1">
            <p className="text-[11px] text-muted-foreground leading-relaxed">
              Update the interview date, time, and assigned interviewer.
            </p>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label className="text-[11px] font-medium text-foreground">
                  Scheduled Date & Time <span className="text-destructive">*</span>
                </label>
                <span className="text-[10px] text-muted-foreground">
                  Local Time ({Intl.DateTimeFormat().resolvedOptions().timeZone})
                </span>
              </div>
              <Input
                type="datetime-local"
                value={rescheduleScheduledAt}
                onChange={(e) => setRescheduleScheduledAt(e.target.value)}
                className="h-8 text-xs"
                required
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Assigned Interviewer</label>
              <select
                value={rescheduleInterviewerId || ''}
                onChange={(e) =>
                  setRescheduleInterviewerId(e.target.value ? Number(e.target.value) : undefined)
                }
                className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
              >
                {interviewers.map((int) => (
                  <option key={int.id} value={int.id}>
                    {int.name} ({int.roles.join(', ')})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">
                Round Schedule Status <span className="text-destructive">*</span>
              </label>
              <select
                value={rescheduleStatus}
                onChange={(e) => setRescheduleStatus(e.target.value as any)}
                className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
              >
                <option value="scheduled">Scheduled</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setReschedulingRound(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="xs" disabled={savingReschedule} className="gap-1">
                {savingReschedule && <Loader2 className="w-3 h-3 animate-spin" />}
                Save Schedule
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* SUB-MODAL: SCORE & EVALUATE ROUND */}
      <Dialog open={!!scoringRound} onOpenChange={(open) => !open && setScoringRound(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" />
              Score & Evaluate Round {scoringRound?.roundNumber}:{' '}
              {scoringRound?.roundDetails?.name || `Round ${scoringRound?.roundNumber}`}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveScore} className="space-y-3 text-xs pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Score Rating</label>
                <select
                  value={roundScore}
                  onChange={(e) => setRoundScore(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="">Ungraded / No Score</option>
                  <option value="Poor">Poor (Below Bar)</option>
                  <option value="Average">Average (Borderline)</option>
                  <option value="Good">Good (Meets Bar)</option>
                  <option value="Excellent">Excellent (Strong Hire)</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Round Outcome / Result</label>
                <select
                  value={roundResult}
                  onChange={(e) => setRoundResult(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="passed">Passed</option>
                  <option value="failed">Failed</option>
                  <option value="rejected">Rejected</option>
                  <option value="skipped">Skipped</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Round Status</label>
                <select
                  value={roundStatus}
                  onChange={(e) => setRoundStatus(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="completed">Completed</option>
                  <option value="in_progress">In Progress</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="pending">Pending</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Evaluating Interviewer</label>
                {isInterviewer ? (
                  <div className="h-8 text-xs rounded-md border border-input bg-muted/40 px-2 flex items-center text-foreground font-medium">
                    {scoringRound?.interviewer?.name || myInterviewer?.name || user?.name || user?.email}
                  </div>
                ) : (
                  <select
                    value={roundInterviewerId || ''}
                    onChange={(e) =>
                      setRoundInterviewerId(e.target.value ? Number(e.target.value) : undefined)
                    }
                    className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                  >
                    <option value="">None / Unassigned</option>
                    {interviewers.map((int) => (
                      <option key={int.id} value={int.id}>
                        {int.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Evaluation Feedback & Notes</label>
              <textarea
                className="w-full h-20 p-2 text-xs rounded-md border border-input bg-card text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
                placeholder="Candidate performed well on algorithms and coding tests..."
                value={roundFeedback}
                onChange={(e) => setRoundFeedback(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button
                type="button"
                variant="ghost"
                size="xs"
                onClick={() => setScoringRound(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="xs" disabled={savingScore} className="gap-1">
                {savingScore && <Loader2 className="w-3 h-3 animate-spin" />}
                Save Evaluation
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Delete Round Confirmation Modal */}
      <ConfirmDialog
        open={!!roundToDeleteId}
        onOpenChange={(open) => !open && setRoundToDeleteId(null)}
        title="Remove Interview Round"
        description="Are you sure you want to remove this interview round from this candidate application? Any recorded score or feedback for this round will be deleted."
        confirmText="Remove Round"
        variant="danger"
        loading={deletingRoundId !== null}
        onConfirm={handleConfirmDeleteRound}
      />

      {/* Delete Application Confirmation Modal */}
      <ConfirmDialog
        open={isDeleteAppConfirmOpen}
        onOpenChange={setIsDeleteAppConfirmOpen}
        title="Delete Candidate Application"
        description={
          <span>
            Are you sure you want to permanently delete the application for{' '}
            <strong className="text-foreground">{candidate?.name}</strong>? This will remove all
            associated interview rounds and documents permanently.
          </span>
        }
        confirmText="Delete Application"
        variant="danger"
        loading={isDeleting}
        onConfirm={handleConfirmDeleteApplication}
      />
    </Dialog >
  );
};
