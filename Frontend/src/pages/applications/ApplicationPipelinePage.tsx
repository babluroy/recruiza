import React, { useEffect, useState, useMemo } from 'react';
import { useOrgStore } from '../../store/orgStore';
import { applicationApi } from '../../api/application.api';
import { jobPostApi } from '../../api/jobPost.api';
import { JobApplication, JobPost, ApplicationStatus, PaginationInfo } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { extractArray } from '../../lib/utils';
import { AddCandidateDialog } from '../../components/applications/AddCandidateDialog';
import { CandidateDetailDialog } from '../../components/applications/CandidateDetailDialog';
import {
  KanbanPipelineSkeleton,
  PipelineTableSkeleton,
} from '../../components/shared/SkeletonLoaders';
import { UsersRoundCollaboration } from '@/components/icons';
import {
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
  LayoutGrid,
  List,
  ArrowUpDown,
  X,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  Loader2,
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
  !isDecided(app) &&
  (app.status === 'in_review' ||
    (Boolean(app.allRoundsPassed) &&
      !['applied', 'screening', 'ai_in_progress', 'manual_review_needed', 'interviewing', 'ai_accepted'].includes(
        app.status
      )));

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

type ViewMode = 'board' | 'list';
type SortOption = 'newest' | 'oldest' | 'score' | 'name' | 'experience';

export const ApplicationPipelinePage: React.FC = () => {
  const { currentOrg } = useOrgStore();
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);

  // View Mode Preference persisted in localStorage
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    try {
      const saved = localStorage.getItem('ats_view_preference');
      return saved === 'list' || saved === 'board' ? saved : 'board';
    } catch {
      return 'board';
    }
  });

  const handleViewModeChange = (mode: ViewMode) => {
    setViewMode(mode);
    try {
      localStorage.setItem('ats_view_preference', mode);
    } catch (err) {
      console.error('Failed to save view preference to localStorage', err);
    }
  };

  // Pagination State
  const [page, setPage] = useState<number>(1);
  const [limit, setLimit] = useState<number>(20);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);

  // Per-Column Kanban Pagination State (Jira / Trello pattern)
  const INITIAL_COLUMN_LIMIT = 10;
  const COLUMN_PAGE_SIZE = 10;
  const [columnVisibleCounts, setColumnVisibleCounts] = useState<Record<string, number>>({});
  const [loadingMoreServer, setLoadingMoreServer] = useState(false);

  // Filter States
  const [selectedJobId, setSelectedJobId] = useState<number | undefined>();
  const [selectedStage, setSelectedStage] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [minScore, setMinScore] = useState<number | undefined>();
  const [pendingOnly, setPendingOnly] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  // Dialog States
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [candidateModalTab, setCandidateModalTab] = useState<'profile' | 'rounds' | 'decision'>('profile');
  const [isAddCandidateOpen, setIsAddCandidateOpen] = useState(false);

  // Search Debouncing (300ms)
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const fetchApplications = async () => {
    try {
      setLoading(true);
      let res;
      const isPendingStage = selectedStage === 'decision_pending' || pendingOnly;
      const effectiveLimit = viewMode === 'board' ? 100 : limit;
      const effectivePage = viewMode === 'board' ? 1 : page;

      if (isPendingStage) {
        res = await applicationApi.getPendingDecisions({
          page: effectivePage,
          limit: effectiveLimit,
          jobPostId: selectedJobId,
          search: debouncedSearch.trim() || undefined,
        });
      } else {
        const statusParam =
          selectedStage !== 'all' && selectedStage !== 'decision_pending'
            ? (selectedStage as ApplicationStatus)
            : undefined;

        res = await applicationApi.getAll({
          page: effectivePage,
          limit: effectiveLimit,
          jobPostId: selectedJobId,
          status: statusParam,
          search: debouncedSearch.trim() || undefined,
          minAiMatchScore: minScore,
        });
      }

      const raw = (res.data as any)?.data || res.data;
      setApplications(extractArray<JobApplication>(res.data, 'applications'));
      if (raw?.pagination) {
        setPagination(raw.pagination);
      } else {
        setPagination(null);
      }
    } catch (err) {
      console.error('Failed to load applications', err);
      setApplications([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCandidateUpdated = (updatedCandidate?: JobApplication) => {
    if (!updatedCandidate) {
      fetchApplications();
      return;
    }

    if (pendingOnly || (selectedStage !== 'all' && selectedStage !== 'decided')) {
      fetchApplications();
      return;
    }

    const nextApps = applications.some((app) => app.id === updatedCandidate.id)
      ? applications.map((app) =>
          app.id === updatedCandidate.id ? { ...app, ...updatedCandidate } : app
        )
      : [updatedCandidate, ...applications];

    setApplications(nextApps);

    if (viewMode === 'board') {
      const mergedCandidate =
        nextApps.find((app) => app.id === updatedCandidate.id) || updatedCandidate;
      const targetColumn = PIPELINE_COLUMNS.find((col) => col.filter(mergedCandidate));
      if (targetColumn) {
        const targetColumnApps = nextApps.filter((app) => targetColumn.filter(app));
        const targetIndex = targetColumnApps.findIndex((app) => app.id === mergedCandidate.id);
        if (targetIndex >= 0) {
          setColumnVisibleCounts((prev) => {
            const currentLimit = prev[targetColumn.id] || INITIAL_COLUMN_LIMIT;
            if (targetIndex < currentLimit) return prev;
            return {
              ...prev,
              [targetColumn.id]: targetIndex + 1,
            };
          });
        }
      }
    }
  };

  // Load more applications from server in board view if total exceeds loaded count
  const loadMoreServerCandidates = async () => {
    if (loadingMoreServer || !pagination?.hasNextPage) return;
    try {
      setLoadingMoreServer(true);
      const nextPage = (pagination.page || 1) + 1;
      const isPendingStage = selectedStage === 'decision_pending' || pendingOnly;
      let res;

      if (isPendingStage) {
        res = await applicationApi.getPendingDecisions({
          page: nextPage,
          limit: 100,
          jobPostId: selectedJobId,
          search: debouncedSearch.trim() || undefined,
        });
      } else {
        const statusParam =
          selectedStage !== 'all' && selectedStage !== 'decision_pending'
            ? (selectedStage as ApplicationStatus)
            : undefined;

        res = await applicationApi.getAll({
          page: nextPage,
          limit: 100,
          jobPostId: selectedJobId,
          status: statusParam,
          search: debouncedSearch.trim() || undefined,
          minAiMatchScore: minScore,
        });
      }

      const raw = (res.data as any)?.data || res.data;
      const newApps = extractArray<JobApplication>(res.data, 'applications');
      setApplications((prev) => {
        const existingIds = new Set(prev.map((a) => a.id));
        const filteredNew = newApps.filter((a) => !existingIds.has(a.id));
        return [...prev, ...filteredNew];
      });
      if (raw?.pagination) {
        setPagination(raw.pagination);
      }
    } catch (err) {
      console.error('Failed to load more server applications', err);
    } finally {
      setLoadingMoreServer(false);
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
    setSelectedJobId(undefined);
    setPage(1);
    setColumnVisibleCounts({});
    fetchJobs();
  }, [currentOrg?.id]);

  // Reset pagination & per-column visible counts whenever filters change
  useEffect(() => {
    setPage(1);
    setColumnVisibleCounts({});
  }, [selectedJobId, selectedStage, minScore, pendingOnly, debouncedSearch]);

  // Fetch applications when org, page, limit, viewMode, or any filter changes
  useEffect(() => {
    fetchApplications();
  }, [currentOrg?.id, page, limit, viewMode, selectedJobId, selectedStage, minScore, pendingOnly, debouncedSearch]);

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      fetchApplications();
    }
  };

  const clearFilters = () => {
    setSelectedJobId(undefined);
    setSelectedStage('all');
    setSearchQuery('');
    setDebouncedSearch('');
    setMinScore(undefined);
    setPendingOnly(false);
    setSortBy('newest');
    setPage(1);
  };

  const hasActiveFilters = Boolean(
    selectedJobId ||
    selectedStage !== 'all' ||
    searchQuery.trim() ||
    minScore !== undefined ||
    pendingOnly ||
    sortBy !== 'newest'
  );

  // Filtered & Sorted Candidates
  const safeApplications = Array.isArray(applications) ? applications : [];

  const filteredCandidates = useMemo(() => {
    return safeApplications.filter((candidate) => {
      // Local stage matching for board view column categorization
      if (selectedStage !== 'all' && viewMode === 'list') {
        const col = PIPELINE_COLUMNS.find((c) => c.id === selectedStage);
        if (col && !col.filter(candidate)) {
          return false;
        }
      }
      return true;
    });
  }, [safeApplications, selectedStage, viewMode]);

  // Sorted candidates for List View
  const sortedCandidates = useMemo(() => {
    return [...filteredCandidates].sort((a, b) => {
      if (sortBy === 'newest') {
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
      if (sortBy === 'oldest') {
        return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      }
      if (sortBy === 'score') {
        return (b.aiMatchScore || 0) - (a.aiMatchScore || 0);
      }
      if (sortBy === 'name') {
        return a.name.localeCompare(b.name);
      }
      if (sortBy === 'experience') {
        const expA = parseFloat(a.experienceYears || '0') || 0;
        const expB = parseFloat(b.experienceYears || '0') || 0;
        return expB - expA;
      }
      return 0;
    });
  }, [filteredCandidates, sortBy]);

  const getPositionTitle = (candidate: JobApplication) => {
    return (
      candidate.jobPostTitle ||
      candidate.jobTitle ||
      jobs.find((j) => j.id === candidate.jobPostId)?.title ||
      (candidate.jobPostId ? `Position #${candidate.jobPostId}` : 'Position')
    );
  };

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col gap-3.5">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2.5 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Candidate Pipeline & ATS
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Autonomous resume evaluation, fit scoring, stage progression, and interview tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* View Switcher (Board vs List) */}
          <div className="flex items-center rounded-md border border-border bg-secondary/60 p-0.5">
            <button
              type="button"
              onClick={() => handleViewModeChange('board')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded transition-all font-medium ${viewMode === 'board'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
                }`}
              title="Kanban Board View"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Board</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange('list')}
              className={`flex items-center gap-1.5 px-2.5 py-1 text-xs rounded transition-all font-medium ${viewMode === 'list'
                ? 'bg-card text-foreground shadow-sm'
                : 'text-muted-foreground hover:text-foreground'
                }`}
              title="Table List View"
            >
              <List className="w-3.5 h-3.5" />
              <span>List</span>
            </button>
          </div>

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

      {/* Filter Toolbar with All Required Filters */}
      <div className="shrink-0 flex flex-wrap items-center gap-2 p-2 rounded-lg bg-card border border-border text-xs">
        {/* Job Position Filter */}
        <div className="flex items-center gap-1.5 min-w-[170px] flex-1 sm:flex-initial">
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

        {/* Pipeline Stage Filter */}
        <div className="flex items-center gap-1.5 min-w-[140px] flex-1 sm:flex-initial">
          <Filter className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
          <select
            value={selectedStage}
            onChange={(e) => setSelectedStage(e.target.value)}
            className="w-full h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <option value="all">All Stages</option>
            <option value="applied">Applied</option>
            <option value="screening">AI Screening</option>
            <option value="review_needed">Review Needed</option>
            <option value="interviewing">Interviewing</option>
            <option value="decision_pending">Decision Pending</option>
            <option value="decided">Decided</option>
          </select>
        </div>

        {/* AI Fit Score Filter */}
        <div className="flex items-center gap-1.5">
          <UsersRoundCollaboration className="w-3.5 h-3.5 text-primary shrink-0" />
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

        {/* Sort By Filter (List View & general sorting) */}
        {viewMode === 'list' && (
          <div className="flex items-center gap-1.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="h-8 text-xs rounded-md border border-input bg-card px-2 text-foreground focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="score">Highest Match Score</option>
              <option value="name">Candidate Name (A-Z)</option>
              <option value="experience">Experience (High to Low)</option>
            </select>
          </div>
        )}

        {/* Pending Final Decision Toggle Button */}
        <button
          type="button"
          onClick={() => setPendingOnly(!pendingOnly)}
          className={`h-8 px-2.5 rounded-md text-xs font-medium border transition-colors flex items-center gap-1.5 ${pendingOnly
            ? 'bg-amber-500/10 border-amber-500/40 text-amber-600 dark:text-amber-400 font-semibold'
            : 'border-border bg-muted/20 text-muted-foreground hover:text-foreground'
            }`}
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Pending Decision</span>
        </button>

        {/* Clear Filters Reset */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="xs"
            onClick={clearFilters}
            className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 px-2"
          >
            <X className="w-3 h-3" />
            Clear
          </Button>
        )}

        {/* Search Input */}
        <div className="relative ml-auto w-full sm:w-56">
          <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
          <Input
            placeholder="Search candidate, role, city..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            className="pl-8 text-xs h-8"
          />
        </div>
      </div>

      {/* Main Content: Board View or List View */}
      {loading ? (
        viewMode === 'board' ? (
          <KanbanPipelineSkeleton columnsCount={PIPELINE_COLUMNS.length} />
        ) : (
          <div className="flex-1 min-h-0 rounded-lg border border-border bg-card overflow-hidden">
            <PipelineTableSkeleton rowsCount={8} />
          </div>
        )
      ) : viewMode === 'board' ? (
        /* ============================================================ */
        /* KANBAN BOARD VIEW                                            */
        /* ============================================================ */
        <div className="flex-1 min-h-0 overflow-x-auto pb-2 flex gap-3.5 items-start">
          {PIPELINE_COLUMNS.map((col) => {
            const allColumnCandidates = filteredCandidates.filter((app) => col.filter(app));
            const visibleLimit = columnVisibleCounts[col.id] || INITIAL_COLUMN_LIMIT;
            const visibleCandidates = allColumnCandidates.slice(0, visibleLimit);
            const remainingInColumn = allColumnCandidates.length - visibleCandidates.length;
            const canLoadMoreFromServer = Boolean(pagination?.hasNextPage) && remainingInColumn === 0;

            const handleLoadMore = () => {
              if (remainingInColumn > 0) {
                setColumnVisibleCounts((prev) => ({
                  ...prev,
                  [col.id]: (prev[col.id] || INITIAL_COLUMN_LIMIT) + COLUMN_PAGE_SIZE,
                }));
              } else if (canLoadMoreFromServer && !loadingMoreServer) {
                loadMoreServerCandidates();
              }
            };

            const handleScroll = (e: React.UIEvent<HTMLDivElement>) => {
              const target = e.currentTarget;
              // Infinite scroll trigger when scrolled within 50px of bottom
              if (target.scrollHeight - target.scrollTop - target.clientHeight < 50) {
                if (remainingInColumn > 0) {
                  setColumnVisibleCounts((prev) => ({
                    ...prev,
                    [col.id]: (prev[col.id] || INITIAL_COLUMN_LIMIT) + COLUMN_PAGE_SIZE,
                  }));
                } else if (canLoadMoreFromServer && !loadingMoreServer) {
                  loadMoreServerCandidates();
                }
              }
            };

            return (
              <div
                key={col.id}
                className="flex flex-col rounded-lg bg-muted/30 border border-border/70 p-2.5 w-[285px] shrink-0 h-full max-h-full"
              >
                {/* Column Header */}
                <div className="shrink-0 flex items-center justify-between pb-2 px-1 border-b border-border/50">
                  <span className="text-[11.5px] font-medium uppercase tracking-wider text-muted-foreground">
                    {col.title}
                  </span>
                  <span
                    className="text-[11px] font-mono px-1.5 py-0.2 rounded bg-secondary text-muted-foreground border border-border/50"
                    title={`${visibleCandidates.length} displayed of ${allColumnCandidates.length} total in this column`}
                  >
                    {allColumnCandidates.length > visibleCandidates.length
                      ? `${visibleCandidates.length}/${allColumnCandidates.length}`
                      : allColumnCandidates.length}
                  </span>
                </div>

                {/* Candidate Cards Column with Infinite Scroll */}
                <div
                  onScroll={handleScroll}
                  className="flex-1 min-h-0 overflow-y-auto space-y-2.5 pr-0.5 pt-2"
                >
                  {visibleCandidates.map((candidate) => {
                    const positionTitle = getPositionTitle(candidate);

                    return (
                      <div
                        key={candidate.id}
                        onClick={() => {
                          setSelectedCandidateId(candidate.id);
                          setCandidateModalTab(col.isDecisionPending ? 'decision' : 'profile');
                        }}
                        className={`p-3 rounded-lg border ${candidate.isInterviewSchedulingPending
                          ? 'border-red-500/40 bg-card hover:border-red-500/70 shadow-2xs'
                          : 'border-border bg-card hover:border-zinc-400/80 dark:hover:border-zinc-600'
                          } transition-all cursor-pointer space-y-2 select-none group shadow-sm hover:shadow relative overflow-hidden`}
                      >
                        {candidate.isInterviewSchedulingPending && (
                          <div className="absolute top-0 left-0 right-0 h-0.5 bg-red-500" />
                        )}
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
                              <span className="text-[11px] font-medium px-1.5 py-0.5 rounded border border-primary/20 bg-primary/10 text-primary dark:text-white shrink-0 tabular-nums">
                                {candidate.aiMatchScore}/10 Fit Score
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
                        <div className="pt-2 border-t border-border/50 space-y-1.5">
                          <div className="flex items-center justify-between gap-2">
                            {col.id === 'decided' ? (
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <StatusBadge status={candidate.status} />
                                {candidate.rejectedAtRound && (
                                  <span className="text-[10px] text-muted-foreground font-mono">
                                    (R{candidate.rejectedAtRound})
                                  </span>
                                )}
                              </div>
                            ) : col.isDecisionPending ? (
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

                          {candidate.isInterviewSchedulingPending && !col.isDecisionPending && col.id !== 'decided' && (
                            <div className="flex items-center">
                              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 shrink-0 animate-in fade-in duration-200">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                Scheduling Pending (R{candidate.currentRoundNumber || 1})
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {/* Load More Button (Jira / Trello pattern) */}
                  {remainingInColumn > 0 && (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      className="w-full py-2 px-2.5 text-xs font-medium text-muted-foreground hover:text-foreground bg-card hover:bg-secondary/70 border border-dashed border-border/80 hover:border-border rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-2xs group"
                    >
                      <ChevronDown className="w-3.5 h-3.5 text-muted-foreground group-hover:text-foreground transition-transform group-hover:translate-y-0.5" />
                      <span>Load {Math.min(COLUMN_PAGE_SIZE, remainingInColumn)} more</span>
                      <span className="text-[11px] text-muted-foreground/70 font-mono">
                        ({remainingInColumn} left)
                      </span>
                    </button>
                  )}

                  {/* Fetch More from Server if column has no more local cards but server has more */}
                  {canLoadMoreFromServer && (
                    <button
                      type="button"
                      onClick={handleLoadMore}
                      disabled={loadingMoreServer}
                      className="w-full py-2 px-2.5 text-xs font-medium text-primary hover:text-primary/90 bg-primary/5 hover:bg-primary/10 border border-primary/20 rounded-lg transition-all flex items-center justify-center gap-1.5 shadow-2xs"
                    >
                      {loadingMoreServer ? (
                        <>
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          <span>Fetching more...</span>
                        </>
                      ) : (
                        <>
                          <RefreshCw className="w-3 h-3" />
                          <span>Fetch more candidates</span>
                        </>
                      )}
                    </button>
                  )}

                  {allColumnCandidates.length === 0 && (
                    <div className="h-20 border border-dashed border-border/70 rounded-md flex items-center justify-center text-[11px] text-muted-foreground">
                      No candidates
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* ============================================================ */
        /* TABLE LIST VIEW                                              */
        /* ============================================================ */
        <div className="flex-1 min-h-0 rounded-lg border border-border bg-card overflow-hidden shadow-subtle flex flex-col">
          <div className="flex-1 min-h-0 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="sticky top-0 bg-secondary/80 backdrop-blur z-10">
                <tr className="border-b border-border bg-muted/40 text-muted-foreground text-[11px] uppercase tracking-wider font-semibold">
                  <th className="py-3 px-4">Candidate</th>
                  <th className="py-3 px-4">Position</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">AI Fit Score</th>
                  <th className="py-3 px-4">Experience & Location</th>
                  <th className="py-3 px-4">Applied</th>
                  <th className="py-3 px-4">Resume</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {sortedCandidates.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-muted-foreground text-xs">
                      <div className="space-y-1.5">
                        <p>No candidates match your selected filters.</p>
                        {hasActiveFilters && (
                          <Button
                            variant="outline"
                            size="xs"
                            onClick={clearFilters}
                            className="text-xs h-7 gap-1"
                          >
                            <X className="w-3 h-3" />
                            Reset Filters
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ) : (
                  sortedCandidates.map((candidate) => {
                    const positionTitle = getPositionTitle(candidate);
                    const isCandidatePending = isDecisionPending(candidate);

                    return (
                      <tr
                        key={candidate.id}
                        onClick={() => {
                          setSelectedCandidateId(candidate.id);
                          setCandidateModalTab(isCandidatePending ? 'decision' : 'profile');
                        }}
                        className="hover:bg-muted/30 transition-colors cursor-pointer group"
                      >
                        {/* Candidate Name & Contact */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2.5">
                            <div className="w-7 h-7 rounded-full bg-primary/10 text-primary font-semibold flex items-center justify-center shrink-0 text-xs">
                              {candidate.name.charAt(0).toUpperCase()}
                            </div>
                            <div className="min-w-0">
                              <span className="font-semibold text-foreground block truncate group-hover:text-primary transition-colors">
                                {candidate.name}
                              </span>
                              <span className="text-[11px] text-muted-foreground block truncate">
                                {candidate.email}
                              </span>
                            </div>
                          </div>
                        </td>

                        {/* Position */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 text-foreground/90 font-medium">
                            <Briefcase className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                            <span className="truncate max-w-[180px]" title={positionTitle}>
                              {positionTitle}
                            </span>
                          </div>
                        </td>

                        {/* Stage / Status */}
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {isCandidatePending ? (
                              <span className="inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-0.5 rounded-md bg-secondary text-secondary-foreground border border-border">
                                <CheckCircle2 className="w-3 h-3 text-muted-foreground" />
                                Decision Pending
                              </span>
                            ) : (
                              <StatusBadge status={candidate.status} />
                            )}
                            <span className="text-[10.5px] font-mono text-muted-foreground bg-muted px-1.5 py-0.5 rounded border border-border/60">
                              R{candidate.currentRoundNumber || 1}
                            </span>
                            {candidate.isInterviewSchedulingPending && (
                              <span className="inline-flex items-center gap-1.5 text-[10.5px] font-semibold px-2 py-0.5 rounded-md bg-red-500/10 text-red-600 dark:text-red-400 border border-red-500/25 shrink-0">
                                <span className="w-1.5 h-1.5 rounded-full bg-red-500 animate-pulse" />
                                Scheduling Pending (R{candidate.currentRoundNumber || 1})
                              </span>
                            )}
                          </div>
                        </td>

                        {/* AI Match Score */}
                        <td className="py-3 px-4">
                          {candidate.aiMatchScore !== null && candidate.aiMatchScore !== undefined ? (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded border border-primary/20 bg-primary/10 text-primary dark:text-white tabular-nums">
                              {candidate.aiMatchScore}%
                            </span>
                          ) : (
                            <span className="text-muted-foreground text-[11px]">Ungraded</span>
                          )}
                        </td>

                        {/* Experience & City */}
                        <td className="py-3 px-4 text-muted-foreground">
                          <div className="space-y-0.5">
                            <div>{candidate.experienceYears ? `${candidate.experienceYears} yrs` : '—'}</div>
                            <div className="text-[11px] text-muted-foreground/80 truncate max-w-[130px]">
                              {candidate.currentCity || '—'}
                            </div>
                          </div>
                        </td>

                        {/* Applied Date */}
                        <td className="py-3 px-4 text-muted-foreground text-[11px] whitespace-nowrap">
                          {new Date(candidate.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>

                        {/* Instant Resume Check */}
                        <td className="py-3 px-4">
                          {candidate.resumeUrl ? (
                            <a
                              href={candidate.resumeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={(e) => e.stopPropagation()}
                              className="inline-flex items-center gap-1 text-[11px] font-medium px-2 py-1 rounded border border-border bg-secondary hover:bg-secondary/80 text-foreground hover:text-primary transition-colors"
                              title="Open original resume document"
                            >
                              <FileText className="w-3 h-3 text-primary" />
                              <span>Resume</span>
                              <ExternalLink className="w-2.5 h-2.5 text-muted-foreground" />
                            </a>
                          ) : (
                            <span className="text-[11px] text-muted-foreground/60">—</span>
                          )}
                        </td>

                        {/* Action Buttons */}
                        <td className="py-3 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                            {isCandidatePending && (
                              <Button
                                size="xs"
                                variant="default"
                                onClick={() => {
                                  setSelectedCandidateId(candidate.id);
                                  setCandidateModalTab('decision');
                                }}
                                className="h-7 text-xs px-2.5 gap-1 bg-amber-600 hover:bg-amber-700 text-white font-medium"
                              >
                                <Award className="w-3 h-3" />
                                Decide
                              </Button>
                            )}

                            <Button
                              size="xs"
                              variant="outline"
                              onClick={() => {
                                setSelectedCandidateId(candidate.id);
                                setCandidateModalTab('profile');
                              }}
                              className="h-7 text-xs px-2.5"
                            >
                              Review
                            </Button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Pagination Controls Bar (List View) */}
      {viewMode === 'list' && pagination && pagination.total > 0 && (
        <div className="shrink-0 pt-3 pb-1 border-t border-border/60 bg-background/95 backdrop-blur z-10 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-muted-foreground">
            <span>
              Showing {(page - 1) * limit + 1} to{' '}
              {Math.min(page * limit, pagination.total)} of {pagination.total} candidates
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

      {/* Candidate Profile, Rounds & Evaluation Drawer/Modal */}
      <CandidateDetailDialog
        applicationId={selectedCandidateId}
        open={!!selectedCandidateId}
        onOpenChange={(open) => !open && setSelectedCandidateId(null)}
        onUpdated={handleCandidateUpdated}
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
