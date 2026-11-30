import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOrgStore } from '../../store/orgStore';
import { applicationApi } from '../../api/application.api';
import { jobPostApi } from '../../api/jobPost.api';
import { interviewApi } from '../../api/interview.api';
import { JobApplication, JobPost, Interview } from '../../types';
import { Card, CardHeader, CardTitle, CardContent } from '../../components/ui/card';
import { Button } from '../../components/ui/button';
import { StatusBadge } from '../../components/shared/StatusBadge';
import { extractArray } from '../../lib/utils';
import { CandidateDetailDialog } from '../../components/applications/CandidateDetailDialog';
import {
  StatsCardsSkeleton,
  CandidateListSkeleton,
  UpcomingInterviewsSkeleton,
} from '../../components/shared/SkeletonLoaders';
import { Skeleton } from '../../components/ui/skeleton';
import {
  Briefcase,
  Users,
  CalendarCheck,
  ArrowRight,
  TrendingUp,
  CheckCircle2,
  Clock,
  Video,
  Plus,
} from 'lucide-react';
import { UsersRoundCollaboration } from '@/components/icons';

export const DashboardPage: React.FC = () => {
  const { currentOrg } = useOrgStore();
  const [jobs, setJobs] = useState<JobPost[]>([]);
  const [applications, setApplications] = useState<JobApplication[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [pendingDecisions, setPendingDecisions] = useState<JobApplication[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [jobsRes, appsRes, interRes, pendRes] = await Promise.allSettled([
        jobPostApi.getAll({ limit: 100 }),
        applicationApi.getAll(),
        interviewApi.getAll({ result: 'pending' }),
        applicationApi.getPendingDecisions(),
      ]);

      if (jobsRes.status === 'fulfilled') {
        setJobs(extractArray<JobPost>(jobsRes.value?.data, 'jobPosts'));
      }
      if (appsRes.status === 'fulfilled') {
        setApplications(extractArray<JobApplication>(appsRes.value?.data, 'applications'));
      }
      if (interRes.status === 'fulfilled') {
        setInterviews(extractArray<Interview>(interRes.value?.data, 'interviews'));
      }
      if (pendRes.status === 'fulfilled') {
        setPendingDecisions(extractArray<JobApplication>(pendRes.value?.data, 'applications'));
      }
    } catch (err) {
      console.error('Error fetching dashboard data', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, [currentOrg?.id]);

  const safeJobs = Array.isArray(jobs) ? jobs : [];
  const safeApplications = Array.isArray(applications) ? applications : [];
  const safeInterviews = Array.isArray(interviews) ? interviews : [];
  const safePending = Array.isArray(pendingDecisions) ? pendingDecisions : [];

  const publishedJobs = safeJobs.filter((j) => j && j.status === 'published');
  const shortlistedCandidates = safeApplications.filter(
    (a) =>
      a &&
      ['accepted', 'ai_accepted', 'interviewing', 'offered', 'hired'].includes(
        a.status
      )
  );

  const scoredApps = safeApplications.filter(
    (a) => a && a.aiMatchScore !== undefined && a.aiMatchScore !== null
  );
  const avgMatchScore =
    scoredApps.length > 0
      ? Math.round(
        scoredApps.reduce((acc, a) => acc + (a.aiMatchScore || 0), 0) /
        scoredApps.length
      )
      : 0;

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-2 border-b border-border/70">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-display">
            Recruitment Operations
          </h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Real-time pipeline velocity, AI screening evaluations, and confirmed interview schedules.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link to="/jobs/create">
            <Button variant="outline" size="sm" className="gap-1.5 text-xs font-medium">
              <Plus className="w-3.5 h-3.5" />
              Create job
            </Button>
          </Link>
          <Link to="/applications">
            <Button size="sm" className="gap-1.5 text-xs font-medium">
              <Users className="w-3.5 h-3.5" />
              Open ATS pipeline
            </Button>
          </Link>
        </div>
      </div>

      {/* Talent Pulse Bar (Unified Executive Metric Strip) */}
      {loading ? (
        <StatsCardsSkeleton count={4} />
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border bg-card border border-border rounded-lg shadow-xs overflow-hidden">
          {/* Metric 1 */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Active roles</span>
              <Briefcase className="w-3.5 h-3.5 text-muted-foreground/70" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground tracking-tight tabular-nums font-display">
                {publishedJobs.length}
              </span>
              <span className="text-xs text-muted-foreground">
                of {safeJobs.length} total
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {safeJobs.length - publishedJobs.length} drafts or archived
            </p>
          </div>

          {/* Metric 2 */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Total applicants</span>
              <Users className="w-3.5 h-3.5 text-muted-foreground/70" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground tracking-tight tabular-nums font-display">
                {safeApplications.length}
              </span>
              <span className="text-xs text-muted-foreground">
                in pipeline
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Autonomous ingestion active
            </p>
          </div>

          {/* Metric 3 */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>AI qualified candidates</span>
              <UsersRoundCollaboration className="w-3.5 h-3.5 text-primary" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground tracking-tight tabular-nums font-display">
                {shortlistedCandidates.length}
              </span>
              <span className="text-xs text-primary font-medium">
                {safeApplications.length > 0
                  ? `${Math.round(
                    (shortlistedCandidates.length / safeApplications.length) * 100
                  )}% qualification`
                  : '0% rate'}
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Passed AI threshold
            </p>
          </div>

          {/* Metric 4 */}
          <div className="p-4 sm:p-5 flex flex-col justify-between">
            <div className="flex items-center justify-between text-xs font-medium text-muted-foreground">
              <span>Scheduled interviews</span>
              <CalendarCheck className="w-3.5 h-3.5 text-muted-foreground/70" />
            </div>
            <div className="mt-2.5 flex items-baseline gap-2">
              <span className="text-2xl font-bold text-foreground tracking-tight tabular-nums font-display">
                {safeInterviews.length}
              </span>
              <span className="text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                Confirmed
              </span>
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Synced with calendar pool
            </p>
          </div>
        </div>
      )}

      {/* Main Grid: Recent Applications & AI Recruiter Insights */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Left 2 Cols: Recent Candidates & Activity */}
        <div className="lg:col-span-2 space-y-5">
          {/* Recent Candidates List (Linear Table Style) */}
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-[13.5px] font-medium text-foreground">
                  Recent Candidates
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Applicants processed by the autonomous screening agent
                </p>
              </div>
              <Link
                to="/applications"
                className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <CandidateListSkeleton count={5} />
            ) : safeApplications.length === 0 ? (
              <div className="py-10 text-center text-xs text-muted-foreground">
                No candidates yet. Create and publish a job to begin intake.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {safeApplications.slice(0, 6).map((app) => (
                  <div
                    key={app.id}
                    className="px-4 py-2.5 flex items-center justify-between hover:bg-muted/40 transition-colors group"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-secondary border border-border flex items-center justify-center text-xs font-semibold text-foreground shrink-0">
                        {app.name.charAt(0).toUpperCase()}
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-[13px] font-medium text-foreground truncate">
                            {app.name}
                          </span>
                          {app.aiMatchScore !== null &&
                            app.aiMatchScore !== undefined && (
                              <span className="text-[11px] px-1.5 py-0.5 rounded font-medium border border-primary/20 bg-primary/10 text-primary dark:text-primary-foreground shrink-0 tabular-nums">
                                {app.aiMatchScore}% match
                              </span>
                            )}
                        </div>
                        <div className="text-[11px] text-muted-foreground truncate">
                          {app.email}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                      <StatusBadge status={app.status} />
                      <span className="text-[11px] text-muted-foreground hidden sm:inline">
                        {app.createdAt
                          ? new Date(app.createdAt).toLocaleDateString(undefined, {
                            month: 'short',
                            day: 'numeric',
                          })
                          : 'Recent'}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Upcoming Interviews Preview */}
          <div className="rounded-lg border border-border bg-card overflow-hidden">
            <div className="px-4 py-3 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-[13.5px] font-medium text-foreground">
                  Upcoming Interviews
                </h2>
                <p className="text-[11px] text-muted-foreground">
                  Confirmed rounds synced across interviewer calendars
                </p>
              </div>
              <Link
                to="/interviews"
                className="text-xs text-primary hover:underline flex items-center gap-1 font-medium"
              >
                <span>View all</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {loading ? (
              <UpcomingInterviewsSkeleton count={4} />
            ) : safeInterviews.length === 0 ? (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No interviews scheduled yet.
              </div>
            ) : (
              <div className="divide-y divide-border">
                {safeInterviews.slice(0, 4).map((interview) => (
                  <div
                    key={interview.id}
                    className="px-4 py-2.5 flex items-center justify-between hover:bg-muted/40 transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-7 h-7 rounded bg-muted/60 flex items-center justify-center text-muted-foreground shrink-0">
                        <Video className="w-3.5 h-3.5" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[13px] font-medium text-foreground truncate">
                          {interview.candidateName || `Candidate #${interview.applicationId || interview.id}`}
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-2">
                          <span>{interview.jobTitle ? `${interview.jobTitle} (Round ${interview.roundNumber})` : `Round ${interview.roundNumber}`}</span>
                          <span>•</span>
                          <span>
                            {interview.scheduledAt
                              ? new Date(interview.scheduledAt).toLocaleString(undefined, {
                                month: 'short',
                                day: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                              : 'Scheduled'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {interview.meetingLink && (
                        <a
                          href={interview.meetingLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs text-primary hover:underline px-2 py-1 rounded bg-muted/50 hover:bg-muted font-medium flex items-center gap-1"
                        >
                          Join Meet
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Col: AI Recruitment Performance & Decision Queue */}
        <div className="space-y-4">
          {/* AI Screening Precision Card */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-foreground flex items-center gap-1.5">
                <UsersRoundCollaboration className="w-3.5 h-3.5 text-primary" />
                AI screening precision
              </span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 border border-emerald-600/20">
                Active
              </span>
            </div>

            <div className="p-3 rounded-md bg-secondary/50 border border-border/60">
              <div className="text-[11px] text-muted-foreground">
                Average Match Quality
              </div>
              <div className="flex items-baseline gap-2 mt-1">
                {loading ? (
                  <Skeleton className="h-7 w-20" />
                ) : (
                  <>
                    <span className="text-2xl font-bold tracking-tight text-foreground font-display tabular-nums">
                      {avgMatchScore}%
                    </span>
                    <span className="text-[11px] text-emerald-700 dark:text-emerald-400 font-medium flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3" /> High relevance
                    </span>
                  </>
                )}
              </div>
              <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">
                Evaluated against role skills, requirements, and custom technical round parameters.
              </p>
            </div>

            <div className="space-y-2 text-xs pt-1">
              <div className="flex items-center justify-between py-1.5 border-b border-border/60">
                <span className="text-muted-foreground">Total Screenings</span>
                {loading ? (
                  <Skeleton className="h-4 w-8" />
                ) : (
                  <span className="font-medium text-foreground tabular-nums">
                    {safeApplications.length}
                  </span>
                )}
              </div>
              <div className="flex items-center justify-between py-1.5 border-border/60">
                <span className="text-muted-foreground">Pending Decisions</span>
                {loading ? (
                  <Skeleton className="h-4 w-24" />
                ) : (
                  <span className="font-medium text-amber-700 dark:text-amber-400 tabular-nums">
                    {safePending.length} awaiting review
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Quick Decision Queue Card */}
          <div className="rounded-lg border border-border bg-card p-4 space-y-3 shadow-xs">
            <div className="flex items-center justify-between">
              <span className="text-[13px] font-medium text-foreground flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                Action docket ({loading ? '...' : safePending.length})
              </span>
              <Link to="/applications" className="text-[11px] text-primary hover:underline font-medium">
                Open ATS
              </Link>
            </div>

            {loading ? (
              <div className="space-y-2">
                <Skeleton className="h-10 w-full rounded-md" />
                <Skeleton className="h-10 w-full rounded-md" />
              </div>
            ) : safePending.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                All AI screenings reviewed. No pending approvals in queue.
              </p>
            ) : (
              <div className="space-y-2">
                {safePending.slice(0, 3).map((item) => (
                  <div
                    key={item.id}
                    className="p-2.5 rounded-md border border-border/60 bg-muted/20 flex items-center justify-between"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-medium text-foreground truncate">
                        {item.name}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        {item.aiMatchScore ? `${item.aiMatchScore}% fit` : 'Screened'}
                      </div>
                    </div>
                    <Button
                      size="xs"
                      variant="outline"
                      onClick={() => setSelectedCandidateId(item.id)}
                      className="text-[11px] h-6 px-2"
                    >
                      Review
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Candidate Profile & Evaluation Dialog */}
      <CandidateDetailDialog
        applicationId={selectedCandidateId}
        open={!!selectedCandidateId}
        onOpenChange={(open) => !open && setSelectedCandidateId(null)}
        onUpdated={fetchDashboardData}
      />
    </div>
  );
};
