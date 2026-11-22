import React, { useEffect, useState } from 'react';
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
import { extractArray } from '../../lib/utils';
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
import {
  Sparkles,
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
  onUpdated?: () => void;
  initialTab?: 'profile' | 'rounds' | 'decision';
}

export const CandidateDetailDialog: React.FC<CandidateDetailDialogProps> = ({
  applicationId,
  open,
  onOpenChange,
  onUpdated,
  initialTab = 'profile',
}) => {
  const [activeTab, setActiveTab] = useState<'profile' | 'rounds' | 'decision'>(initialTab);
  const [candidate, setCandidate] = useState<JobApplication | null>(null);
  const [rounds, setRounds] = useState<ApplicationInterviewRound[]>([]);
  const [interviewers, setInterviewers] = useState<Interviewer[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const [newRoundStatus, setNewRoundStatus] = useState<InterviewStatus>('pending');
  const [newScheduledAt, setNewScheduledAt] = useState('');
  const [addingRound, setAddingRound] = useState(false);

  // Edit / Score Round Modal State
  const [editingRound, setEditingRound] = useState<ApplicationInterviewRound | null>(null);
  const [roundScore, setRoundScore] = useState<InterviewScore | ''>('Good');
  const [roundResult, setRoundResult] = useState<InterviewResult>('passed');
  const [roundStatus, setRoundStatus] = useState<InterviewStatus>('completed');
  const [roundFeedback, setRoundFeedback] = useState('');
  const [roundScheduledAt, setRoundScheduledAt] = useState('');
  const [roundInterviewerId, setRoundInterviewerId] = useState<number | undefined>();
  const [updatingRound, setUpdatingRound] = useState(false);

  // Finalize Decision State
  const [decision, setDecision] = useState<'selected' | 'offered' | 'hired' | 'rejected'>('selected');
  const [decisionNotes, setDecisionNotes] = useState('');
  const [submittingDecision, setSubmittingDecision] = useState(false);

  // Delete State
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletingRoundId, setDeletingRoundId] = useState<number | null>(null);
  const [roundToDeleteId, setRoundToDeleteId] = useState<number | null>(null);
  const [isDeleteAppConfirmOpen, setIsDeleteAppConfirmOpen] = useState(false);

  const fetchApplicationDetails = async (id: number) => {
    try {
      setLoading(true);
      setError(null);
      const [appRes, roundsRes, intRes] = await Promise.allSettled([
        applicationApi.getById(id),
        applicationApi.getRounds(id),
        interviewerApi.getAll(),
      ]);

      if (appRes.status === 'fulfilled') {
        const raw = appRes.value.data as any;
        const appData = raw?.data || raw;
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
    } catch (err: any) {
      console.error('Error fetching candidate details', err);
      setError(err.message || 'Failed to load candidate');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (open && applicationId) {
      setActiveTab(initialTab || 'profile');
      setIsEditingProfile(false);
      fetchApplicationDetails(applicationId);
    }
  }, [open, applicationId, initialTab]);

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

      const updated = (res.data as any) || res;
      setCandidate(updated);
      setIsEditingProfile(false);
      onUpdated?.();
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
      await applicationApi.updateStatus(candidate.id, newStatus);
      await fetchApplicationDetails(candidate.id);
      onUpdated?.();
    } catch (err: any) {
      console.error('Failed to change status', err);
      alert(err.response?.data?.message || err.message || 'Failed to update status');
    } finally {
      setLoading(false);
    }
  };

  // Handle Add Interview Round
  const handleAddRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate) return;
    try {
      setAddingRound(true);
      setError(null);
      await applicationApi.createRound(candidate.id, {
        roundNumber: Number(newRoundNumber),
        name: newRoundName.trim() || `Round ${newRoundNumber}`,
        interviewerId: newInterviewerId ? Number(newInterviewerId) : null,
        status: newRoundStatus,
        scheduledAt: newScheduledAt ? new Date(newScheduledAt).toISOString() : null,
      });
      setIsAddRoundOpen(false);
      setNewRoundName('');
      setNewScheduledAt('');
      await fetchApplicationDetails(candidate.id);
      onUpdated?.();
    } catch (err: any) {
      console.error('Failed to add round', err);
      setError(err.response?.data?.message || err.message || 'Failed to add interview round');
    } finally {
      setAddingRound(false);
    }
  };

  // Handle Open Edit/Score Round
  const handleOpenScoreRound = async (round: ApplicationInterviewRound) => {
    // Optionally fetch round by ID to verify fresh details
    try {
      if (candidate) {
        const singleRes = await applicationApi.getRoundById(candidate.id, round.id);
        const freshRound = (singleRes.data as any) || singleRes || round;
        setEditingRound(freshRound);
        setRoundScore((freshRound.score as InterviewScore) || 'Good');
        setRoundResult(freshRound.result || 'passed');
        setRoundStatus(freshRound.status || 'completed');
        setRoundFeedback(freshRound.feedback || '');
        setRoundInterviewerId(freshRound.interviewerId || undefined);
        setRoundScheduledAt(
          freshRound.scheduledAt
            ? new Date(freshRound.scheduledAt).toISOString().slice(0, 16)
            : ''
        );
        return;
      }
    } catch (err) {
      console.warn('Could not fetch round by id, using cached', err);
    }
    setEditingRound(round);
    setRoundScore((round.score as InterviewScore) || 'Good');
    setRoundResult(round.result || 'passed');
    setRoundStatus(round.status || 'completed');
    setRoundFeedback(round.feedback || '');
    setRoundInterviewerId(round.interviewerId || undefined);
    setRoundScheduledAt(
      round.scheduledAt ? new Date(round.scheduledAt).toISOString().slice(0, 16) : ''
    );
  };

  // Handle Save Round Score / Status
  const handleSaveRound = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!candidate || !editingRound) return;
    try {
      setUpdatingRound(true);
      setError(null);
      await applicationApi.updateRound(candidate.id, editingRound.id, {
        score: roundScore ? (roundScore as InterviewScore) : null,
        result: roundResult,
        status: roundStatus,
        feedback: roundFeedback.trim() || null,
        interviewerId: roundInterviewerId ? Number(roundInterviewerId) : null,
        scheduledAt: roundScheduledAt ? new Date(roundScheduledAt).toISOString() : null,
        completedAt: roundStatus === 'completed' ? new Date().toISOString() : null,
      });

      setEditingRound(null);
      await fetchApplicationDetails(candidate.id);
      onUpdated?.();
    } catch (err: any) {
      console.error('Failed to update round', err);
      setError(err.response?.data?.message || err.message || 'Failed to update interview round');
    } finally {
      setUpdatingRound(false);
    }
  };

  // Handle Delete Round
  const handleConfirmDeleteRound = async () => {
    if (!candidate || !roundToDeleteId) return;
    try {
      setDeletingRoundId(roundToDeleteId);
      await applicationApi.deleteRound(candidate.id, roundToDeleteId);
      setRoundToDeleteId(null);
      await fetchApplicationDetails(candidate.id);
      onUpdated?.();
    } catch (err: any) {
      console.error('Failed to delete round', err);
      alert(err.response?.data?.message || err.message || 'Failed to delete interview round');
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
      await applicationApi.finalizeDecision(candidate.id, {
        decision,
        notes: decisionNotes.trim() || undefined,
      });

      setDecisionNotes('');
      await fetchApplicationDetails(candidate.id);
      onUpdated?.();
      alert(`Candidate decision (${decision}) finalized successfully!`);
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
      alert(err.response?.data?.message || err.message || 'Failed to delete application');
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
                <div className="flex items-center gap-2">
                  <StatusBadge status={candidate.status} />
                </div>
              </div>
            </DialogHeader>

            {error && (
              <div className="p-3 rounded-md bg-destructive/10 border border-destructive/30 flex items-start gap-2 text-xs text-destructive">
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Navigation Tabs */}
            <Tabs
              value={activeTab}
              onValueChange={(val) => setActiveTab(val as any)}
              className="w-full"
            >
              <TabsList className="grid grid-cols-3 w-full">
                <TabsTrigger value="profile" className="text-xs">
                  Candidate Profile
                </TabsTrigger>
                <TabsTrigger value="rounds" className="text-xs flex items-center gap-1.5">
                  Interview Pipeline ({rounds.length})
                </TabsTrigger>
                <TabsTrigger value="decision" className="text-xs">
                  Evaluation & Decision
                </TabsTrigger>
              </TabsList>

              {/* TAB 1: CANDIDATE PROFILE */}
              <TabsContent value="profile" className="space-y-4 pt-1">
                {/* AI Screening Banner */}
                {candidate.aiMatchScore !== null && candidate.aiMatchScore !== undefined && (
                  <div className="p-3.5 rounded-lg bg-muted/30 border border-border space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-medium text-xs text-foreground">
                        <Sparkles className="w-3.5 h-3.5 text-[#5E6AD2]" />
                        <span>AI Screening Evaluation</span>
                      </div>
                      <span className="text-xs font-semibold px-2 py-0.5 rounded border border-[#5E6AD2]/25 bg-[#5E6AD2]/10 text-[#5E6AD2]">
                        {candidate.aiMatchScore}% Fit Score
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
                  <Button
                    variant="default"
                    size="xs"
                    onClick={() => setIsAddRoundOpen(true)}
                    className="text-xs h-7 gap-1"
                  >
                    <Plus className="w-3 h-3" /> Add Stage Round
                  </Button>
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
                            <Button
                              variant="outline"
                              size="xs"
                              onClick={() => handleOpenScoreRound(round)}
                              className="text-xs h-7 gap-1"
                            >
                              <Pencil className="w-3 h-3" /> Score / Update
                            </Button>
                            <Button
                              variant="ghost"
                              size="xs"
                              onClick={() => setRoundToDeleteId(round.id)}
                              disabled={deletingRoundId === round.id}
                              className="text-xs h-7 text-destructive hover:bg-destructive/10"
                            >
                              <Trash2 className="w-3 h-3" />
                            </Button>
                          </div>
                        </div>

                        {/* Round details grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] pt-1 border-t border-border/50 text-muted-foreground">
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
                  <p className="text-xs text-muted-foreground">
                    Record formal candidate outcome and send notification email. Note: candidates must complete interview rounds before receiving an offer.
                  </p>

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
                <label className="text-[11px] font-medium text-foreground">Status</label>
                <select
                  value={newRoundStatus}
                  onChange={(e) => setNewRoundStatus(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="pending">Pending</option>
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
                <option value="">Auto-assign or none...</option>
                {interviewers.map((int) => (
                  <option key={int.id} value={int.id}>
                    {int.name} ({int.roles.join(', ')})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Scheduled Date & Time</label>
              <Input
                type="datetime-local"
                value={newScheduledAt}
                onChange={(e) => setNewScheduledAt(e.target.value)}
                className="h-8 text-xs"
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

      {/* SUB-MODAL: SCORE & UPDATE ROUND */}
      <Dialog open={!!editingRound} onOpenChange={(open) => !open && setEditingRound(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-sm font-semibold flex items-center gap-2">
              <Award className="w-4 h-4 text-primary" />
              Score & Update Round {editingRound?.roundNumber}
            </DialogTitle>
          </DialogHeader>

          <form onSubmit={handleSaveRound} className="space-y-3 text-xs pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Status</label>
                <select
                  value={roundStatus}
                  onChange={(e) => setRoundStatus(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="pending">Pending</option>
                  <option value="scheduled">Scheduled</option>
                  <option value="in_progress">In Progress</option>
                  <option value="completed">Completed</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Result</label>
                <select
                  value={roundResult}
                  onChange={(e) => setRoundResult(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="pending">Pending</option>
                  <option value="passed">Passed</option>
                  <option value="failed">Failed</option>
                  <option value="rejected">Rejected</option>
                  <option value="skipped">Skipped</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Score Rating</label>
                <select
                  value={roundScore}
                  onChange={(e) => setRoundScore(e.target.value as any)}
                  className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground"
                >
                  <option value="Poor">Poor</option>
                  <option value="Average">Average</option>
                  <option value="Good">Good</option>
                  <option value="Excellent">Excellent</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-medium text-foreground">Interviewer</label>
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
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Scheduled Time</label>
              <Input
                type="datetime-local"
                value={roundScheduledAt}
                onChange={(e) => setRoundScheduledAt(e.target.value)}
                className="h-8 text-xs"
              />
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-foreground">Interview Feedback & Notes</label>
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
                onClick={() => setEditingRound(null)}
              >
                Cancel
              </Button>
              <Button type="submit" size="xs" disabled={updatingRound} className="gap-1">
                {updatingRound && <Loader2 className="w-3 h-3 animate-spin" />}
                Save Round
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
    </Dialog>
  );
};
