import React, { useEffect, useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { jobPostApi } from '../../api/jobPost.api';
import { applicationApi } from '../../api/application.api';
import { JobPost, JobApplication, JobStatus } from '../../types';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { extractArray } from '../../lib/utils';
import { JobDetailSkeleton } from '../../components/shared/SkeletonLoaders';
import {
  ArrowLeft,
  Briefcase,
  MapPin,
  Clock,
  Award,
  Calendar,
  Layers,
  Users,
  Trash2,
  Pencil,
  AlertTriangle,
  Loader2,
  CheckCircle2,
  ExternalLink,
  ChevronRight,
  UserPlus,
  Globe,
  Copy,
  Check,
  Share2,
  Banknote,
} from 'lucide-react';
import { UsersRoundCollaboration } from '@/components/icons';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';
import { Input } from '../../components/ui/input';
import { AddCandidateDialog } from '../../components/applications/AddCandidateDialog';
import { CandidateDetailDialog } from '../../components/applications/CandidateDetailDialog';
import { ShareJobModal } from '../../components/jobs/ShareJobModal';
import { useOrgStore } from '../../store/orgStore';

export const JobDetailPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [job, setJob] = useState<JobPost | null>(null);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusUpdating, setStatusUpdating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Candidate dialog states
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [isAddCandidateOpen, setIsAddCandidateOpen] = useState(false);

  // Delete modal state
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Public candidate link state
  const [copiedLink, setCopiedLink] = useState(false);
  const { currentOrg } = useOrgStore();
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);

  // Application Limit Direct Reset State
  const [resettingLimit, setResettingLimit] = useState(false);
  const [limitResetSuccess, setLimitResetSuccess] = useState(false);

  const handleDirectResetLimit = async () => {
    if (!job) return;
    try {
      setResettingLimit(true);
      await jobPostApi.resetApplicationLimit(job.id, {
        maxApplications: null,
        resetCounter: true,
      });
      setJob({
        ...job,
        maxApplications: null,
        applicationsCount: 0,
        isApplicationLimitReached: false,
      });
      setLimitResetSuccess(true);
      setTimeout(() => setLimitResetSuccess(false), 3000);
    } catch (err: any) {
      console.error('Failed to reset application limit', err);
    } finally {
      setResettingLimit(false);
    }
  };

  const handleCopyLink = () => {
    if (!job) return;
    const url = `${window.location.origin}/apply/${job.id}`;
    navigator.clipboard.writeText(url);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const fetchJobData = async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError(null);

      const [jobRes, appsRes] = await Promise.allSettled([
        jobPostApi.getById(Number(id)),
        applicationApi.getAll({ jobPostId: Number(id) }),
      ]);

      if (jobRes.status === 'fulfilled') {
        const raw = jobRes.value.data as any;
        setJob(raw?.data || raw);
      } else {
        setError('Failed to load job post details');
      }

      if (appsRes.status === 'fulfilled') {
        setApplications(extractArray<JobApplication>(appsRes.value.data, 'applications'));
      }
    } catch (err: any) {
      console.error('Error loading job details', err);
      setError(err.response?.data?.message || err.message || 'Failed to load job post');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchJobData();
  }, [id]);

  const handleStatusChange = async () => {
    if (!job) return;
    const newStatus: JobStatus = job.status === 'published' ? 'closed' : 'published';
    try {
      setStatusUpdating(true);
      await jobPostApi.updateStatus(job.id, newStatus);
      setJob({ ...job, status: newStatus });
    } catch (err: any) {
      console.error('Failed to update status', err);
      alert(err.response?.data?.message || err.message || 'Failed to update position status');
    } finally {
      setStatusUpdating(false);
    }
  };

  const handleDeleteJob = async () => {
    if (!job) return;
    try {
      setDeleting(true);
      await jobPostApi.delete(job.id);
      setIsDeleteOpen(false);
      navigate('/jobs');
    } catch (err: any) {
      console.error('Failed to delete job', err);
      alert(err.response?.data?.message || err.message || 'Failed to delete job post');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return <JobDetailSkeleton />;
  }

  if (error || !job) {
    return (
      <div className="w-full py-20 text-center space-y-4">
        <div className="w-10 h-10 rounded-full bg-destructive/10 text-destructive flex items-center justify-center mx-auto">
          <AlertTriangle className="w-5 h-5" />
        </div>
        <div>
          <h2 className="text-sm font-semibold text-foreground">Job Post Not Found</h2>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            {error || 'This job post does not exist or may have been deleted.'}
          </p>
        </div>
        <Button size="sm" onClick={() => navigate('/jobs')}>
          Back to Job Postings
        </Button>
      </div>
    );
  }

  const roundsCount = job.rounds?.length ?? job.interviewRounds ?? 0;

  return (
    <div className="w-full space-y-6 pb-16">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-3 min-w-0">
          <Link
            to="/jobs"
            className="p-1.5 rounded-md hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors shrink-0"
            title="Back to Job Postings"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div className="min-w-0">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-xl font-semibold tracking-tight text-foreground truncate">
                {job.title}
              </h1>
              <StatusBadge status={job.status} />
              {job.employmentType && (
                <span className="text-xs bg-secondary border border-border/60 text-secondary-foreground px-2 py-0.5 rounded font-medium">
                  {job.employmentType}
                </span>
              )}
            </div>
            <p className="text-xs text-muted-foreground mt-0.5">
              Position ID #{job.id} • Created{' '}
              {new Date(job.createdAt).toLocaleDateString(undefined, {
                year: 'numeric',
                month: 'short',
                day: 'numeric',
              })}
            </p>
          </div>
        </div>

        {/* Header Actions */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsShareModalOpen(true)}
            className="text-xs gap-1.5 font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer"
            title="Share this job with pre-built caption on LinkedIn, WhatsApp, X, etc."
          >
            <Share2 className="w-3.5 h-3.5 text-primary" />
            <span>Share & Caption</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleCopyLink}
            className="text-xs gap-1.5"
            title="Copy candidate public application link"
          >
            {copiedLink ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-500" />
                <span className="text-emerald-500 font-medium">Link Copied!</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Link</span>
              </>
            )}
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => window.open(`/apply/${job.id}`, '_blank')}
            className="text-xs gap-1.5 text-primary hover:text-primary"
            title="Open candidate public application page in new tab"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>View Public Page</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handleStatusChange}
            disabled={statusUpdating}
            className="text-xs"
          >
            {statusUpdating
              ? 'Updating...'
              : job.status === 'published'
                ? 'Close Position'
                : 'Publish Position'}
          </Button>

          {job.maxApplications ? (
            <Button
              variant="outline"
              size="sm"
              onClick={handleDirectResetLimit}
              disabled={resettingLimit}
              className={`text-xs gap-1.5 ${job.isApplicationLimitReached ? 'border-destructive/40 text-destructive hover:bg-destructive/10' : ''}`}
              title="Reset application limit and counter"
            >
              <Users className="w-3.5 h-3.5" />
              <span>
                {limitResetSuccess
                  ? '✓ Limit Reset'
                  : resettingLimit
                    ? 'Resetting...'
                    : 'Reset Limit'}
              </span>
            </Button>
          ) : null}

          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(`/jobs/${job.id}/edit`)}
            className="text-xs gap-1.5"
          >
            <Pencil className="w-3.5 h-3.5" />
            Edit
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setIsDeleteOpen(true)}
            className="text-xs gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Delete
          </Button>
        </div>
      </div>

      {/* Metric Cards Row */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[11px] text-muted-foreground flex items-center gap-1">
              <Users className="w-3.5 h-3.5 text-muted-foreground/70" />
              Applications
            </span>
            {job.maxApplications ? (
              <span className={`text-[10px] font-bold px-1.5 py-0.2 rounded ${job.isApplicationLimitReached ? 'bg-destructive/15 text-destructive' : 'bg-primary/10 text-primary'}`}>
                {job.isApplicationLimitReached ? 'Limit Reached' : 'Limit Set'}
              </span>
            ) : null}
          </div>
          <p className="text-xs font-semibold text-foreground truncate flex items-center justify-between">
            <span>
              {job.applicationsCount ?? applications.length}
              {job.maxApplications ? ` / ${job.maxApplications}` : ' (All)'}
            </span>
            {job.maxApplications ? (
              <button
                type="button"
                onClick={handleDirectResetLimit}
                disabled={resettingLimit}
                className="text-[10px] text-primary hover:underline font-normal cursor-pointer ml-1 shrink-0"
                title="Reset application limit and counter"
              >
                {limitResetSuccess ? '✓ Reset' : resettingLimit ? '...' : 'Reset'}
              </button>
            ) : null}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Briefcase className="w-3.5 h-3.5 text-muted-foreground/70" />
            Type
          </span>
          <p className="text-xs font-semibold text-foreground truncate">
            {job.employmentType || 'Full Time'}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <MapPin className="w-3.5 h-3.5 text-muted-foreground/70" />
            Location
          </span>
          <p className="text-xs font-semibold text-foreground truncate">
            {job.location || 'Remote'}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Banknote className="w-3.5 h-3.5 text-muted-foreground/70" />
            Salary
          </span>
          <p className="text-xs font-semibold text-foreground truncate">
            {job.hideSalary ? 'Confidential' : job.salary || 'Competitive'}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Award className="w-3.5 h-3.5 text-muted-foreground/70" />
            Experience
          </span>
          <p className="text-xs font-semibold text-foreground truncate">
            {job.minExperienceYears ? `${job.minExperienceYears}+ Years` : 'Any Experience'}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Clock className="w-3.5 h-3.5 text-muted-foreground/70" />
            Notice
          </span>
          <p className="text-xs font-semibold text-foreground truncate">
            {job.noticePeriod || 'Standard'}
          </p>
        </div>

        <div className="p-3 rounded-lg border border-border bg-card space-y-1">
          <span className="text-[11px] text-muted-foreground flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-muted-foreground/70" />
            Deadline
          </span>
          <p className="text-xs font-semibold text-foreground truncate flex items-center gap-1.5">
            {job.applicationDeadline ? (() => {
              const d = new Date(job.applicationDeadline);
              const isExpired = !isNaN(d.getTime()) && (
                d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0
                  ? new Date() > new Date(new Date(d).setUTCHours(23, 59, 59, 999))
                  : new Date() > d
              );
              return (
                <>
                  <span className={isExpired ? 'text-destructive font-bold' : ''}>
                    {d.toLocaleDateString()}
                  </span>
                  {isExpired && (
                    <span className="text-[10px] px-1 py-0.5 rounded bg-destructive/10 text-destructive font-semibold">
                      Expired
                    </span>
                  )}
                </>
              );
            })() : 'Rolling'}
          </p>
        </div>
      </div>

      {/* Main Grid: Details & Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Description, Skills, Interview Rounds (2 cols) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Job Description */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Job Description & Scope</h2>
            <div className="text-xs text-foreground/90 leading-relaxed whitespace-pre-wrap">
              {job.description}
            </div>
          </div>

          {/* Required Skills */}
          {job.skills && (
            <div className="rounded-lg border border-border bg-card p-5 space-y-3">
              <h2 className="text-sm font-semibold text-foreground">Required Skills & Technologies</h2>
              <div className="flex flex-wrap gap-2">
                {job.skills.split(',').map((skill, i) => (
                  <span
                    key={i}
                    className="text-xs bg-secondary border border-border/60 text-secondary-foreground px-2.5 py-1 rounded-md font-medium"
                  >
                    {skill.trim()}
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* Interview Rounds Pipeline */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-3">
              <div>
                <h2 className="text-sm font-semibold text-foreground flex items-center gap-2">
                  <Layers className="w-4 h-4 text-primary" />
                  Interview Pipeline Stages ({roundsCount})
                </h2>
                <p className="text-xs text-muted-foreground">
                  Structured assessment stages configured for candidate evaluation.
                </p>
              </div>

              <Button
                variant="outline"
                size="xs"
                onClick={() => navigate(`/jobs/${job.id}/edit`)}
                className="text-xs h-7 gap-1"
              >
                <Pencil className="w-3 h-3" />
                Configure Rounds
              </Button>
            </div>

            {roundsCount === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground border border-dashed border-border rounded-md">
                No interview rounds configured. Click "Configure Rounds" in edit mode to define stages.
              </div>
            ) : (
              <div className="space-y-3">
                {job.rounds?.map((round, idx) => {
                  const isAiScreening =
                    round.title === 'screening' ||
                    round.title === 'ai_interview' ||
                    (round as any).type === 'ai_interview' ||
                    (round.name && round.name.toLowerCase().includes('screening'));

                  const roundInterviewers = round.interviewers || [];

                  return (
                    <div
                      key={round.id || idx}
                      className="p-3.5 rounded-md border border-border bg-muted/20 space-y-2 text-xs"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <span className="w-5 h-5 rounded bg-primary/10 text-primary font-semibold text-[11px] flex items-center justify-center">
                            {round.roundNumber}
                          </span>
                          <span className="font-medium text-foreground text-xs">{round.name}</span>
                          <span className="text-[10px] capitalize px-2 py-0.5 rounded-full border border-border bg-secondary text-secondary-foreground font-medium">
                            {round.title}
                          </span>
                        </div>
                        <span className="text-[11px] text-muted-foreground flex items-center gap-1 font-mono">
                          <Clock className="w-3 h-3" />
                          {round.durationMinutes} min
                        </span>
                      </div>

                      {round.description && (
                        <p className="text-[11px] text-muted-foreground pl-7">
                          {round.description}
                        </p>
                      )}

                      {/* Per-Round Assigned Interviewer(s) */}
                      <div className="pt-1.5 pl-7 flex flex-wrap items-center gap-2">
                        {isAiScreening ? (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-primary bg-primary/10 px-2 py-0.5 rounded border border-primary/20">
                            <UsersRoundCollaboration className="w-3 h-3" /> AI Screening Agent
                          </span>
                        ) : roundInterviewers.length > 0 ? (
                          roundInterviewers.map((intr, iIdx) => (
                            <span
                              key={iIdx}
                              className="inline-flex items-center gap-1.5 text-[10.5px] font-medium text-foreground bg-secondary px-2 py-0.5 rounded border border-border"
                            >
                              <Users className="w-3 h-3 text-primary" />
                              {intr.name || intr.interviewerEmail || 'Interviewer'}
                              {intr.interviewerEmail && (
                                <span className="text-[10px] text-muted-foreground font-mono">
                                  &lt;{intr.interviewerEmail}&gt;
                                </span>
                              )}
                            </span>
                          ))
                        ) : (
                          <span className="text-[10.5px] text-muted-foreground italic">
                            No interviewer assigned
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: ATS Candidates & Timelines (1 col) */}
        <div className="space-y-6">
          {/* Candidates Box */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-border/60 pb-2">
              <h3 className="text-sm font-semibold text-foreground flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Candidates ({applications.length})
              </h3>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setIsAddCandidateOpen(true)}
                  className="text-xs h-6 px-2 gap-1"
                >
                  <UserPlus className="w-3 h-3" />
                  Add
                </Button>
                <Link
                  to="/applications"
                  className="text-xs text-primary hover:underline flex items-center gap-0.5 font-medium"
                >
                  ATS
                  <ChevronRight className="w-3 h-3" />
                </Link>
              </div>
            </div>

            {applications.length === 0 ? (
              <div className="py-4 text-center space-y-2">
                <p className="text-xs text-muted-foreground">
                  No candidate applications received yet for this position.
                </p>
                <Button
                  variant="outline"
                  size="xs"
                  onClick={() => setIsAddCandidateOpen(true)}
                  className="text-xs h-7 gap-1"
                >
                  <UserPlus className="w-3 h-3" />
                  Add First Candidate
                </Button>
              </div>
            ) : (
              <div className="divide-y divide-border/60">
                {applications.slice(0, 5).map((app) => (
                  <div
                    key={app.id}
                    onClick={() => setSelectedCandidateId(app.id)}
                    className="py-2.5 px-1.5 flex items-center justify-between text-xs cursor-pointer hover:bg-muted/40 rounded transition-colors group"
                  >
                    <div className="min-w-0">
                      <span className="font-medium text-foreground block truncate group-hover:text-primary transition-colors">
                        {app.name}
                      </span>
                      <span className="text-[11px] text-muted-foreground block truncate">
                        {app.email}
                      </span>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                ))}

                {applications.length > 5 && (
                  <div className="pt-2 text-center">
                    <Link
                      to="/applications"
                      className="text-xs text-primary hover:underline font-medium"
                    >
                      + {applications.length - 5} more candidates
                    </Link>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Job Timeline & Metadata Card */}
          <div className="rounded-lg border border-border bg-card p-5 space-y-3.5 text-xs">
            <h3 className="text-sm font-semibold text-foreground border-b border-border/60 pb-2">
              Position Metadata
            </h3>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-[11px]">Position ID</span>
              <code className="bg-muted px-1.5 py-0.5 rounded font-mono text-[11px] text-foreground border border-border/60">
                #{job.id}
              </code>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-[11px]">Visibility</span>
              <span className="capitalize font-medium text-foreground">{job.status}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-muted-foreground text-[11px]">Created At</span>
              <span className="text-foreground font-medium">
                {new Date(job.createdAt).toLocaleDateString()}
              </span>
            </div>

            {job.updatedAt && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-[11px]">Last Updated</span>
                <span className="text-foreground font-medium">
                  {new Date(job.updatedAt).toLocaleDateString()}
                </span>
              </div>
            )}

            {job.applicationDeadline && (
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground text-[11px]">Application Deadline</span>
                <span className="text-foreground font-medium text-primary">
                  {new Date(job.applicationDeadline).toLocaleDateString()}
                </span>
              </div>
            )}
          </div>

          {/* Danger Zone: Delete Option */}
          <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 space-y-3">
            <div>
              <h4 className="text-xs font-semibold text-destructive flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5" />
                Delete Position
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">
                Permanently delete this role, all applicant records, and rounds.
              </p>
            </div>
            <Button
              variant="destructive"
              size="xs"
              onClick={() => setIsDeleteOpen(true)}
              className="text-xs w-full"
            >
              Delete Job Post
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      <Dialog open={isDeleteOpen} onOpenChange={setIsDeleteOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Delete Job Posting
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Are you sure you want to delete <strong className="text-foreground">{job.title}</strong>? All associated candidates and interview rounds will be permanently removed.
            </p>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsDeleteOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleDeleteJob}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete Job Post'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Candidate Profile, Interview Rounds & Evaluation Dialog */}
      <CandidateDetailDialog
        applicationId={selectedCandidateId}
        open={!!selectedCandidateId}
        onOpenChange={(open) => !open && setSelectedCandidateId(null)}
        onUpdated={fetchJobData}
      />

      {/* Add Candidate Application Dialog */}
      <AddCandidateDialog
        open={isAddCandidateOpen}
        onOpenChange={setIsAddCandidateOpen}
        defaultJobPostId={job ? job.id : undefined}
        onSuccess={fetchJobData}
      />

      {/* Social & Platform Share Modal with Pre-Built Caption */}
      <ShareJobModal
        job={job}
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        companyName={currentOrg?.companyName || currentOrg?.name}
      />
    </div>
  );
};
