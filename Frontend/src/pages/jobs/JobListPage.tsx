import React, { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { jobPostApi } from '../../api/jobPost.api';
import { JobPost, JobStatus, PaginationInfo } from '../../types';
import { Button } from '../../components/ui/button';
import { Input } from '../../components/ui/input';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { extractArray } from '../../lib/utils';
import { JobCardsSkeleton } from '../../components/shared/SkeletonLoaders';
import { useOrgStore } from '../../store/orgStore';
import {
  ShareJobModal,
  generateJobShareCaption,
} from '../../components/jobs/ShareJobModal';
import {
  Plus,
  Briefcase,
  Clock,
  MapPin,
  DollarSign,
  Search,
  Calendar,
  Award,
  Layers,
  Users,
  Pencil,
  Trash2,
  ChevronRight,
  ChevronLeft,
  AlertTriangle,
  Globe,
  Copy,
  Check,
  ExternalLink,
  Share2,
  Linkedin,
  Twitter,
  MessageCircle,
} from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '../../components/ui/dialog';

export const JobListPage: React.FC = () => {
  const navigate = useNavigate();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'closed'>('all');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  // Status counts
  const [counts, setCounts] = useState({ all: 0, published: 0, draft: 0, closed: 0 });

  // Delete Job state
  const [jobToDelete, setJobToDelete] = useState<JobPost | null>(null);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  // Link copy state
  const [copiedId, setCopiedId] = useState<number | null>(null);

  // Org and Share modal state
  const { currentOrg } = useOrgStore();
  const [shareModalJob, setShareModalJob] = useState<JobPost | null>(null);

  const handleCopyLink = (jobId: number, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const url = `${window.location.origin}/apply/${jobId}`;
    navigator.clipboard.writeText(url);
    setCopiedId(jobId);
    setTimeout(() => {
      setCopiedId((curr) => (curr === jobId ? null : curr));
    }, 2000);
  };

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Fetch paginated jobs
  const fetchJobs = async () => {
    try {
      setLoading(true);
      const res = await jobPostApi.getAll({
        page,
        limit,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: debouncedSearch.trim() || undefined,
      });

      const data = (res.data as any)?.data || res.data;
      if (data) {
        setJobs(data.jobPosts || []);
        if (data.pagination) {
          setPagination(data.pagination);
        }
      }
    } catch (err) {
      console.error('Failed to load jobs', err);
      setJobs([]);
      setPagination(null);
    } finally {
      setLoading(false);
    }
  };

  // Fetch status counts across entire dataset
  const fetchCounts = async () => {
    try {
      const [allRes, pubRes, draftRes, closedRes] = await Promise.allSettled([
        jobPostApi.getAll({ limit: 1 }),
        jobPostApi.getAll({ limit: 1, status: 'published' }),
        jobPostApi.getAll({ limit: 1, status: 'draft' }),
        jobPostApi.getAll({ limit: 1, status: 'closed' }),
      ]);

      setCounts({
        all: allRes.status === 'fulfilled' ? ((allRes.value.data as any)?.data?.pagination?.total ?? (allRes.value.data as any)?.pagination?.total ?? 0) : 0,
        published: pubRes.status === 'fulfilled' ? ((pubRes.value.data as any)?.data?.pagination?.total ?? (pubRes.value.data as any)?.pagination?.total ?? 0) : 0,
        draft: draftRes.status === 'fulfilled' ? ((draftRes.value.data as any)?.data?.pagination?.total ?? (draftRes.value.data as any)?.pagination?.total ?? 0) : 0,
        closed: closedRes.status === 'fulfilled' ? ((closedRes.value.data as any)?.data?.pagination?.total ?? (closedRes.value.data as any)?.pagination?.total ?? 0) : 0,
      });
    } catch (err) {
      console.error('Failed to load job counts', err);
    }
  };

  useEffect(() => {
    fetchJobs();
  }, [currentOrg?.id, page, limit, statusFilter, debouncedSearch]);

  useEffect(() => {
    fetchCounts();
  }, [currentOrg?.id]);

  const handleStatusChange = async (id: number, currentStatus: JobStatus) => {
    const newStatus: JobStatus = currentStatus === 'published' ? 'closed' : 'published';
    try {
      setUpdatingId(id);
      await jobPostApi.updateStatus(id, newStatus);
      await Promise.all([fetchJobs(), fetchCounts()]);
    } catch (err) {
      console.error('Failed to update status', err);
    } finally {
      setUpdatingId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!jobToDelete) return;
    try {
      setDeletingId(jobToDelete.id);
      await jobPostApi.delete(jobToDelete.id);
      setJobToDelete(null);
      await Promise.all([fetchJobs(), fetchCounts()]);
    } catch (err: any) {
      console.error('Failed to delete job', err);
      alert(err.response?.data?.message || err.message || 'Failed to delete job post');
    } finally {
      setDeletingId(null);
    }
  };

  const safeJobs = Array.isArray(jobs) ? jobs : [];

  return (
    <div className="h-full flex-1 min-h-0 flex flex-col gap-3.5">
      {/* Page Header */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2.5 border-b border-border/50">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-foreground">
            Job Postings
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Manage open roles, candidate criteria, timelines, and interview round pipelines.
          </p>
        </div>

        <Button
          onClick={() => navigate('/jobs/create')}
          size="sm"
          className="gap-1.5 text-xs"
        >
          <Plus className="w-3.5 h-3.5" />
          Create Job
        </Button>
      </div>

      {/* Filter and Search Bar */}
      <div className="shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 max-w-sm">
          <div className="relative w-full">
            <Search className="w-3.5 h-3.5 text-muted-foreground/60 absolute left-2.5 top-2.5 pointer-events-none" />
            <Input
              placeholder="Search by role title..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-8 text-xs h-8"
            />
          </div>
        </div>

        {/* Status Filter Tabs (Draft, Published, Closed) */}
        <div className="inline-flex h-8 items-center rounded-lg bg-secondary/80 p-0.5 border border-border/50 text-xs">
          <button
            type="button"
            onClick={() => {
              setStatusFilter('all');
              setPage(1);
            }}
            className={`px-3 py-1 rounded-md text-xs font-medium transition-all ${statusFilter === 'all'
              ? 'bg-card text-foreground shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            All <span className="opacity-70">({counts.all})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('published');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${statusFilter === 'published'
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 shadow-[0_0_4px_rgba(16,185,129,0.7)]" />
            <span>Published</span>
            <span className="opacity-75">({counts.published})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('draft');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${statusFilter === 'draft'
              ? 'bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/30 shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-amber-500 shadow-[0_0_4px_rgba(245,158,11,0.7)]" />
            <span>Draft</span>
            <span className="opacity-75">({counts.draft})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setStatusFilter('closed');
              setPage(1);
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-medium transition-all ${statusFilter === 'closed'
              ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 shadow-xs font-semibold'
              : 'text-muted-foreground hover:text-foreground'
              }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 shadow-[0_0_4px_rgba(244,63,94,0.7)]" />
            <span>Closed</span>
            <span className="opacity-75">({counts.closed})</span>
          </button>
        </div>
      </div>

      {/* Main Jobs List / Table */}
      {loading ? (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <JobCardsSkeleton count={5} />
        </div>
      ) : safeJobs.length === 0 ? (
        <div className="flex-1 min-h-0 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-lg border border-border border-dashed p-10 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center mx-auto text-muted-foreground">
              <Briefcase className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-medium text-foreground">No job postings found</h3>
              <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
                {searchQuery
                  ? 'No jobs match your search query. Clear search to see all listings.'
                  : 'Create your first job listing to initiate automated resume screening and candidate pipelines.'}
              </p>
            </div>
            {searchQuery ? (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearchQuery('');
                  setStatusFilter('all');
                  setPage(1);
                }}
              >
                Reset Filters
              </Button>
            ) : (
              <Button size="sm" onClick={() => navigate('/jobs/create')}>
                <Plus className="w-3.5 h-3.5 mr-1" />
                Create Job
              </Button>
            )}
          </div>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto pr-1">
          <div className="rounded-lg border border-border bg-card divide-y divide-border">
            {safeJobs.map((job) => (
              <div
                key={job.id}
                onClick={() => navigate(`/jobs/${job.id}`)}
                className={`p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:bg-muted/40 transition-all cursor-pointer group border-l-4 ${
                  job.status === 'published'
                    ? 'border-l-emerald-500 bg-emerald-500/[0.015]'
                    : job.status === 'draft'
                    ? 'border-l-amber-500 bg-amber-500/[0.015]'
                    : 'border-l-rose-500/70 bg-muted/20 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-2.5 flex-wrap">
                    <span className={`text-[14px] font-semibold tracking-tight flex items-center gap-1.5 ${
                      job.status === 'closed'
                        ? 'text-muted-foreground group-hover:text-foreground'
                        : 'text-foreground group-hover:text-primary transition-colors'
                    }`}>
                      {job.title}
                      <ChevronRight className="w-3.5 h-3.5 opacity-0 group-hover:opacity-100 transition-opacity text-primary shrink-0" />
                    </span>
                    <StatusBadge status={job.status} />
                    {job.employmentType && (
                      <span className="text-[11px] bg-secondary border border-border/60 text-secondary-foreground px-2 py-0.5 rounded font-medium">
                        {job.employmentType}
                      </span>
                    )}
                    <span className="text-[11px] text-muted-foreground flex items-center gap-1">
                      <Layers className="w-3 h-3 text-muted-foreground/70" />
                      {job.rounds && job.rounds.length > 0
                        ? `${job.rounds.length} rounds`
                        : job.interviewRounds
                          ? `${job.interviewRounds} rounds`
                          : 'No rounds'}
                    </span>
                    {job.maxApplications ? (
                      <span className={`text-[11px] flex items-center gap-1 font-medium px-1.5 py-0.5 rounded border ${job.isApplicationLimitReached ? 'bg-destructive/10 text-destructive border-destructive/30 font-semibold' : 'bg-secondary text-secondary-foreground border-border/60'}`}>
                        <Users className="w-3 h-3" />
                        {job.isApplicationLimitReached ? 'Limit Reached' : `${job.applicationsCount ?? 0}/${job.maxApplications}`}
                      </span>
                    ) : null}
                  </div>

                  <p className="text-xs text-muted-foreground line-clamp-1 max-w-2xl">
                    {job.description}
                  </p>

                  <div className="flex items-center gap-2 flex-wrap pt-0.5 text-[11px] text-muted-foreground">
                    {job.skills?.split(',').slice(0, 4).map((skill, i) => (
                      <span
                        key={i}
                        className="bg-muted border border-border/40 text-foreground/80 px-1.5 py-0.5 rounded text-[10.5px]"
                      >
                        {skill.trim()}
                      </span>
                    ))}

                    {job.minExperienceYears !== undefined && job.minExperienceYears !== null && (
                      <span className="flex items-center gap-1 ml-1 text-muted-foreground">
                        <Award className="w-3 h-3 text-muted-foreground/70" />
                        {job.minExperienceYears === 0 ? 'Any exp' : `${job.minExperienceYears}+ yrs exp`}
                      </span>
                    )}

                    {job.noticePeriod && (
                      <span className="flex items-center gap-1 ml-1 text-muted-foreground">
                        <Clock className="w-3 h-3 text-muted-foreground/70" />
                        {job.noticePeriod}
                      </span>
                    )}

                    {job.location && (
                      <span className="flex items-center gap-1 ml-1 text-muted-foreground">
                        <MapPin className="w-3 h-3 text-muted-foreground/70" />
                        {job.location}
                      </span>
                    )}

                    {job.salary && !job.hideSalary && (
                      <span className="flex items-center gap-1 ml-1 text-muted-foreground">
                        <DollarSign className="w-3 h-3 text-muted-foreground/70" />
                        {job.salary}
                      </span>
                    )}

                    {job.applicationDeadline && (() => {
                      const d = new Date(job.applicationDeadline);
                      const isExpired = !isNaN(d.getTime()) && (
                        d.getUTCHours() === 0 && d.getUTCMinutes() === 0 && d.getUTCSeconds() === 0
                          ? new Date() > new Date(new Date(d).setUTCHours(23, 59, 59, 999))
                          : new Date() > d
                      );
                      return (
                        <span className={`flex items-center gap-1 ml-1 ${isExpired ? 'text-destructive font-medium' : 'text-muted-foreground'}`}>
                          <Calendar className={`w-3 h-3 ${isExpired ? 'text-destructive' : 'text-muted-foreground/70'}`} />
                          Deadline: {d.toLocaleDateString()}
                          {isExpired && (
                            <span className="text-[10px] px-1 py-0.2 rounded bg-destructive/10 text-destructive font-semibold">
                              Expired
                            </span>
                          )}
                        </span>
                      );
                    })()}
                  </div>

                  {/* Public Application Link Bar & Social Sharing */}
                  <div
                    className="flex items-center gap-2 pt-1 flex-wrap"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-muted/60 border border-border/60 text-[11px] text-muted-foreground max-w-full">
                      <Globe className="w-3 h-3 text-primary shrink-0" />
                      <span className="font-medium text-foreground/85 shrink-0">Apply Link:</span>
                      <a
                        href={`/apply/${job.id}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-primary hover:underline font-mono text-[11px] flex items-center gap-1 truncate max-w-[170px] sm:max-w-[280px]"
                        title={`Open public application page for ${job.title}`}
                      >
                        <span className="truncate">{`${window.location.origin}/apply/${job.id}`}</span>
                        <ExternalLink className="w-2.5 h-2.5 shrink-0 text-primary" />
                      </a>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 px-2 text-[11px] gap-1 text-muted-foreground hover:text-foreground"
                      onClick={(e) => handleCopyLink(job.id, e)}
                      title="Copy public candidate application link"
                    >
                      {copiedId === job.id ? (
                        <>
                          <Check className="w-3 h-3 text-emerald-500" />
                          <span className="text-emerald-500 font-medium">Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3 h-3" />
                          <span>Copy</span>
                        </>
                      )}
                    </Button>
                  </div>
                </div>

                {/* Action Buttons */}
                <div
                  className="flex items-center gap-2 shrink-0 pt-2 md:pt-0"
                  onClick={(e) => e.stopPropagation()}
                >
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 gap-1 font-semibold text-primary border-primary/30 hover:bg-primary/10 cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      setShareModalJob(job);
                    }}
                    title="Share this job with pre-built caption on LinkedIn, WhatsApp, X, etc."
                  >
                    <Share2 className="w-3 h-3 text-primary" />
                    <span>Share</span>
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className="text-xs h-7 gap-1"
                    onClick={() => navigate(`/jobs/${job.id}/edit`)}
                  >
                    <Pencil className="w-3 h-3" />
                    Edit
                  </Button>

                  <Button
                    variant="outline"
                    size="sm"
                    className={`text-xs h-7 font-medium transition-colors ${
                      job.status === 'draft'
                        ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                        : job.status === 'published'
                        ? 'border-rose-500/25 text-muted-foreground hover:text-rose-600 hover:border-rose-500/40 hover:bg-rose-500/10'
                        : 'border-emerald-500/25 text-muted-foreground hover:text-emerald-600 hover:border-emerald-500/40 hover:bg-emerald-500/10'
                    }`}
                    disabled={updatingId === job.id}
                    onClick={() => handleStatusChange(job.id, job.status)}
                  >
                    {updatingId === job.id
                      ? 'Updating...'
                      : job.status === 'published'
                        ? 'Close Position'
                        : job.status === 'draft'
                          ? 'Publish Position'
                          : 'Reopen Position'}
                  </Button>

                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-xs h-7 px-2 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
                    onClick={() => setJobToDelete(job)}
                    title="Delete job post"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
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
              {Math.min(page * limit, pagination.total)} of {pagination.total} positions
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

      {/* Delete Job Confirmation Dialog */}
      <Dialog open={!!jobToDelete} onOpenChange={(open) => !open && setJobToDelete(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Delete Job Posting
            </DialogTitle>
            <p className="text-xs text-muted-foreground">
              Are you sure you want to delete <strong className="text-foreground">{jobToDelete?.title}</strong>? All associated candidates and interview rounds will be permanently removed.
            </p>
          </DialogHeader>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setJobToDelete(null)}
              disabled={deletingId === jobToDelete?.id}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              size="sm"
              onClick={handleConfirmDelete}
              disabled={deletingId === jobToDelete?.id}
            >
              {deletingId === jobToDelete?.id ? 'Deleting...' : 'Delete Job Post'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Social & Platform Share Modal with Pre-Built Caption */}
      <ShareJobModal
        job={shareModalJob}
        isOpen={Boolean(shareModalJob)}
        onClose={() => setShareModalJob(null)}
        companyName={currentOrg?.companyName || currentOrg?.name}
      />
    </div>
  );
};
