import React, { useEffect, useState } from 'react';
import { applicationApi } from '../../api/application.api';
import { jobPostApi } from '../../api/jobPost.api';
import { JobApplication, JobPost, ApplicationStatus } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { extractArray } from '../../lib/utils';
import { AddCandidateDialog } from '../../components/applications/AddCandidateDialog';
import { CandidateDetailDialog } from '../../components/applications/CandidateDetailDialog';
import {
  Sparkles,
  Search,
  RefreshCw,
  Plus,
  Clock,
  Filter,
  CheckCircle2,
  Briefcase,
  FileText,
  ExternalLink,
  Award,
} from 'lucide-react';

interface PipelineColumn {
  id: string;
  title: string;
  isDecisionPending?: boolean;
  filter: (app: JobApplication) => boolean;
}

const isDecided = (app: JobApplication) =>
  ['offered', 'hired', 'rejected', 'ai_rejected', 'accepted'].includes(app.status) ||
  Boolean(app.decidedAt);

const isDecisionPending = (app: JobApplication) =>
  !isDecided(app) && (Boolean(app.allRoundsPassed) || app.status === 'in_review');

const PIPELINE_COLUMNS: PipelineColumn[] = [
  {
    id: 'applied',
    title: 'Applied',
    filter: (app) =>
      !isDecided(app) &&
      !isDecisionPending(app) &&
      (app.status === 'applied' ||
        (!['screening', 'ai_in_progress', 'manual_review_needed', 'interviewing', 'ai_accepted'].includes(
          app.status
        ))),
  },
  {
    id: 'screening',
    title: 'AI Screening',
    filter: (app) =>
      !isDecided(app) &&
      !isDecisionPending(app) &&
      (app.status === 'screening' || app.status === 'ai_in_progress'),
  },
  {
    id: 'review_needed',
    title: 'Review Needed',
    filter: (app) =>
      !isDecided(app) &&
      !isDecisionPending(app) &&
      app.status === 'manual_review_needed',
  },
  {
    id: 'interviewing',
    title: 'Interviewing',
    filter: (app) =>
      !isDecided(app) &&
      !isDecisionPending(app) &&
      (app.status === 'interviewing' || app.status === 'ai_accepted'),
  },
  {
    id: 'decision_pending',
    title: 'Decision Pending',
    isDecisionPending: true,
    filter: (app) => isDecisionPending(app),
  },
  {
    id: 'decided',
    title: 'Decided',
    filter: (app) => isDecided(app),
  },
];

export const ApplicationPipelinePage: React.FC = () => {
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [selectedJobId, setSelectedJobId] = useState<number | undefined>();
  const [searchQuery, setSearchQuery] = useState('');
  const [minScore, setMinScore] = useState<number | undefined>();
  const [pendingOnly, setPendingOnly] = useState(false);

  // Dialog States
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [candidateModalTab, setCandidateModalTab] = useState<'profile' | 'rounds' | 'decision'>('profile');
  const [isAddCandidateOpen, setIsAddCandidateOpen] = useState(false);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      let res;
      if (pendingOnly) {
        res = await applicationApi.getPendingDecisions({
          jobPostId: selectedJobId,
          search: searchQuery.trim() || undefined,
        });
      } else {
        res = await applicationApi.getAll({
          jobPostId: selectedJobId,
          search: searchQuery.trim() || undefined,
          minAiMatchScore: minScore,
        });
      }
      setApplications(extractArray<JobApplication>(res.data, 'applications'));
    } catch (err) {
      console.error('Failed to load applications', err);
      setApplications([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchJobs = async () => {
    try {
      const res = await jobPostApi.getAll({ limit: 100 });
      setJobs(extractArray<JobPost>(res.data, 'jobPosts'));
    } catch (err) {
      console.error('Failed to load jobs', err);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, []);

  useEffect(() => {
    fetchApplications();
  }, [selectedJobId, minScore, pendingOnly]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      fetchApplications();
    }
  };

  const safeApplications = Array.isArray(applications) ? applications : [];
  const filteredCandidates = safeApplications.filter((candidate) => {
    if (!searchQuery.trim()) return true;
    const query = searchQuery.toLowerCase();
    return (
      candidate.name.toLowerCase().includes(query) ||
      candidate.email.toLowerCase().includes(query) ||
      (candidate.aiScreeningSummary &&
        candidate.aiScreeningSummary.toLowerCase().includes(query))
    );
  });

  return (
    <div className="space-y-4">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-1 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Candidate Pipeline & ATS
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Autonomous resume evaluation, fit scoring, stage progression, and interview tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="default"
            size="sm"
            onClick={() => setIsAddCandidateOpen(true)}
            className="text-xs h-8 gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Candidate
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={fetchApplications}
            className="text-xs h-8 gap-1"
            title="Refresh candidate data"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 p-2 rounded-lg bg-card border border-border text-xs">
        {/* Job Filter */}
        <div className="flex items-center gap-1.5 min-w-[180px]">
          <Briefcase className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <select
            value={selectedJobId || ''}
            onChange={(e) =>
              setSelectedJobId(e.target.value ? Number(e.target.value) : undefined)
            }
            className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">All Job Positions</option>
            {jobs.map((job) => (
              <option key={job.id} value={job.id}>
                {job.title}
              </option>
            ))}
          </select>
        </div>

        {/* AI Score Filter */}
        <div className="flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#5E6AD2] shrink-0" />
          <select
            value={minScore || ''}
            onChange={(e) =>
              setMinScore(e.target.value ? Number(e.target.value) : undefined)
            }
            className="h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="">All Match Scores</option>
            <option value="60">≥ 60% Match</option>
            <option value="75">≥ 75% Match</option>
            <option value="85">≥ 85% Match</option>
          </select>
        </div>

        {/* Pending Final Decision Toggle */}
        <button
          type="button"
          onClick={() => setPendingOnly(!pendingOnly)}
          className={`h-8 px-2.5 rounded-md text-xs font-medium border transition-colors flex items-center gap-1.5 ${
            pendingOnly
              ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400 font-semibold'
              : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
          }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          Pending Final Decision
        </button>

        {/* Search Input */}
        <div className="relative ml-auto w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
          <Input
            placeholder="Search candidate or skill..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="pl-8 text-xs h-8"
          />
        </div>
      </div>

      {/* Linear Kanban Pipeline Board */}
      {loading ? (
        <div className="py-20 text-center text-xs text-muted-foreground">
          Loading ATS pipeline...
        </div>
      ) : (
        <div className="flex gap-3.5 overflow-x-auto pb-4 items-start">
          {PIPELINE_COLUMNS.map((col) => {
            const columnCandidates = filteredCandidates.filter((app) => col.filter(app));

            return (
              <div
                key={col.id}
                className="flex flex-col rounded-lg bg-muted/30 border border-border/70 p-2.5 w-[275px] shrink-0 h-[calc(100vh-14rem)]"
              >
                {/* Column Header */}
                <div className="flex items-center justify-between pb-2 px-1 border-b border-border/50">
                  <span className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">
                    {col.title}
                  </span>
                  <span className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border/50">
                    {columnCandidates.length}
                  </span>
                </div>

                {/* Candidate Cards Column */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-0.5 pt-2">
                  {columnCandidates.map((candidate) => {
                    const positionTitle =
                      candidate.jobPostTitle ||
                      candidate.jobTitle ||
                      jobs.find((j) => j.id === candidate.jobPostId)?.title ||
                      (candidate.jobPostId ? `Position #${candidate.jobPostId}` : 'Position');

                    return (
                      <div
                        key={candidate.id}
                        onClick={() => {
                          setSelectedCandidateId(candidate.id);
                          setCandidateModalTab(col.isDecisionPending ? 'decision' : 'profile');
                        }}
                        className="p-3 rounded-lg border border-border bg-card hover:border-zinc-400/80 dark:hover:border-zinc-600 transition-all cursor-pointer space-y-2 select-none group shadow-sm hover:shadow"
                      >
                        {/* Header: Candidate Name & Fit Score */}
                        <div className="flex items-start justify-between gap-1.5">
                          <div className="min-w-0 flex-1">
                            <span className="text-[13px] font-semibold text-foreground truncate block leading-tight group-hover:text-primary transition-colors">
                              {candidate.name}
                            </span>
                            <span className="text-[11px] text-muted-foreground truncate block mt-0.5">
                              {candidate.email}
                            </span>
                          </div>

                          {candidate.aiMatchScore !== null &&
                            candidate.aiMatchScore !== undefined && (
                              <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded border border-[#5E6AD2]/25 bg-[#5E6AD2]/10 text-[#5E6AD2] shrink-0 font-mono">
                                {candidate.aiMatchScore}% Fit
                              </span>
                            )}
                        </div>

                        {/* Position & Candidate Details */}
                        <div className="space-y-1 pt-0.5">
                          <div className="flex items-center gap-1.5 text-xs text-foreground/90 font-medium">
                            <Briefcase className="w-3.5 h-3.5 text-primary shrink-0" />
                            <span className="truncate" title={positionTitle}>
                              {positionTitle}
                            </span>
                          </div>

                          {(candidate.experienceYears || candidate.currentCity) && (
                            <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                              {candidate.experienceYears && (
                                <span>{candidate.experienceYears} yrs exp</span>
                              )}
                              {candidate.experienceYears && candidate.currentCity && <span>•</span>}
                              {candidate.currentCity && (
                                <span className="truncate">{candidate.currentCity}</span>
                              )}
                            </div>
                          )}
                        </div>

                        {/* Highlighted Current Round & Instant Resume Button */}
                        <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/50">
                          {col.isDecisionPending ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border shrink-0">
                              <CheckCircle2 className="w-3 h-3 text-muted-foreground" />
                              Rounds Passed
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/25 shrink-0 shadow-subtle">
                              <Clock className="w-3 h-3 text-primary" />
                              Round {candidate.currentRoundNumber || 1}
                            </span>
                          )}

                          {candidate.resumeUrl ? (
                            <a
                              href={candidate.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border border-border/80 bg-secondary/80 hover:bg-secondary text-foreground hover:text-primary transition-colors shrink-0"
                              title="Check resume instantly in a new tab"
                            >
                              <FileText className="w-3 h-3 text-primary" />
                              <span>Resume</span>
                              <ExternalLink className="w-2.5 h-2.5 text-muted-foreground" />
                            </a>
                          ) : (
                            <span className="text-[10.5px] text-muted-foreground/60">
                              No Resume
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {columnCandidates.length === 0 && (
                    <div className="h-20 border border-dashed border-border/70 rounded-md flex items-center justify-center text-[11px] text-muted-foreground">
                      No candidates
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Candidate Profile, Rounds & Evaluation Drawer/Modal */}
      <CandidateDetailDialog
        applicationId={selectedCandidateId}
        open={!!selectedCandidateId}
        onOpenChange={(open) => !open && setSelectedCandidateId(null)}
        onUpdated={fetchApplications}
        initialTab={candidateModalTab}
      />

      {/* Add Candidate Application Modal */}
      <AddCandidateDialog
        open={isAddCandidateOpen}
        onOpenChange={setIsAddCandidateOpen}
        defaultJobPostId={selectedJobId}
        onSuccess={fetchApplications}
      />
    </div>
  );
};
