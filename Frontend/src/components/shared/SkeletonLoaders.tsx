import React from 'react';
import { Skeleton } from '../ui/skeleton';

/**
 * Metric/KPI Stat Cards Skeleton
 * Used in Dashboard, JobListPage, InterviewsPage, InterviewersPage
 */
export const StatsCardsSkeleton: React.FC<{ count?: number; className?: string }> = ({
  count = 4,
  className = 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3',
}) => {
  return (
    <div className={className}>
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-3.5 rounded-lg border border-border bg-card space-y-2">
          <div className="flex items-center justify-between">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-4 w-4 rounded-full" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <Skeleton className="h-7 w-12" />
            <Skeleton className="h-3 w-16" />
          </div>
          <Skeleton className="h-2.5 w-28 mt-1" />
        </div>
      ))}
    </div>
  );
};

/**
 * Recent Candidate Rows Skeleton
 * Used in Dashboard & Applicants Preview
 */
export const CandidateListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
            <div className="space-y-1.5 min-w-0">
              <div className="flex items-center gap-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-3.5 w-16 rounded" />
              </div>
              <Skeleton className="h-2.5 w-36" />
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0">
            <Skeleton className="h-5 w-20 rounded-full" />
            <Skeleton className="h-2.5 w-12 hidden sm:block" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Upcoming Interviews Skeleton
 * Used in Dashboard
 */
export const UpcomingInterviewsSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-4 py-2.5 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Skeleton className="w-7 h-7 rounded shrink-0" />
            <div className="space-y-1.5 min-w-0">
              <Skeleton className="h-3.5 w-32" />
              <div className="flex items-center gap-2">
                <Skeleton className="h-2.5 w-24" />
                <Skeleton className="h-2.5 w-16" />
              </div>
            </div>
          </div>
          <Skeleton className="h-6 w-16 rounded shrink-0" />
        </div>
      ))}
    </div>
  );
};

/**
 * Job Posts List Skeleton
 * Used in JobListPage
 */
export const JobCardsSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="rounded-lg border border-border bg-card divide-y divide-border">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 sm:px-5 sm:py-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 flex-1 min-w-0">
            <div className="flex items-center gap-2.5">
              <Skeleton className="h-4 w-44" />
              <Skeleton className="h-4 w-16 rounded-full" />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-16" />
              <Skeleton className="h-3 w-24" />
              <Skeleton className="h-3 w-20" />
            </div>
          </div>
          <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
            <Skeleton className="h-7 w-20 rounded" />
            <Skeleton className="h-7 w-16 rounded" />
            <Skeleton className="h-7 w-7 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Job Detail Full Page Skeleton
 * Used in JobDetailPage
 */
export const JobDetailSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-6 pb-16 animate-pulse">
      {/* Header Skeleton */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-4 border-b border-border/50">
        <div className="space-y-2.5">
          <div className="flex items-center gap-2">
            <Skeleton className="h-3.5 w-24" />
            <Skeleton className="h-3 w-3" />
            <Skeleton className="h-3.5 w-36" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-7 w-64" />
            <Skeleton className="h-5 w-20 rounded-full" />
          </div>
          <div className="flex items-center gap-3">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-24 rounded" />
          <Skeleton className="h-8 w-20 rounded" />
          <Skeleton className="h-8 w-8 rounded" />
        </div>
      </div>

      {/* 4 Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="p-3.5 rounded-lg border border-border bg-card space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-5 w-24" />
            <Skeleton className="h-2.5 w-20" />
          </div>
        ))}
      </div>

      {/* Main Content Area: Left & Right */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="p-5 rounded-lg border border-border bg-card space-y-3">
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-11/12" />
            <Skeleton className="h-3 w-4/5" />
            <Skeleton className="h-3 w-5/6" />
          </div>
          <div className="p-5 rounded-lg border border-border bg-card space-y-3">
            <Skeleton className="h-4 w-28" />
            <div className="flex flex-wrap gap-2">
              <Skeleton className="h-6 w-20 rounded" />
              <Skeleton className="h-6 w-16 rounded" />
              <Skeleton className="h-6 w-24 rounded" />
              <Skeleton className="h-6 w-28 rounded" />
            </div>
          </div>
        </div>
        <div className="space-y-4">
          <div className="p-5 rounded-lg border border-border bg-card space-y-3">
            <Skeleton className="h-4 w-36" />
            <div className="space-y-2">
              <Skeleton className="h-12 w-full rounded" />
              <Skeleton className="h-12 w-full rounded" />
              <Skeleton className="h-12 w-full rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Job Edit/Create Form Skeleton
 * Used in EditJobPage
 */
export const JobFormSkeleton: React.FC = () => {
  return (
    <div className="w-full space-y-6 pb-16 animate-pulse">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-border/50">
        <div className="flex items-center gap-3">
          <Skeleton className="h-8 w-8 rounded" />
          <div className="space-y-1">
            <Skeleton className="h-5 w-48" />
            <Skeleton className="h-3 w-32" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-8 w-20 rounded" />
          <Skeleton className="h-8 w-28 rounded" />
        </div>
      </div>

      {/* Form Card */}
      <div className="rounded-lg border border-border bg-card p-6 space-y-5 max-w-4xl mx-auto">
        <div className="space-y-1.5">
          <Skeleton className="h-3 w-20" />
          <Skeleton className="h-9 w-full" />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-16" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-9 w-full" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-32 w-full" />
        </div>

        <div className="space-y-1.5">
          <Skeleton className="h-3 w-24" />
          <Skeleton className="h-9 w-full" />
        </div>
      </div>
    </div>
  );
};

/**
 * Kanban Board Pipeline Skeleton
 * Used in ApplicationPipelinePage
 */
export const KanbanPipelineSkeleton: React.FC<{ columnsCount?: number }> = ({
  columnsCount = 5,
}) => {
  return (
    <div className="flex-1 min-h-0 overflow-x-auto pb-2 flex gap-3.5 items-start">
      {Array.from({ length: columnsCount }).map((_, colIndex) => (
        <div
          key={colIndex}
          className="w-72 shrink-0 flex flex-col max-h-full rounded-lg border border-border bg-muted/30"
        >
          {/* Column Header */}
          <div className="p-3 border-b border-border/60 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-4 w-6 rounded-full" />
            </div>
            <Skeleton className="h-4 w-4 rounded-full" />
          </div>

          {/* Column Cards */}
          <div className="p-2.5 space-y-2.5">
            {Array.from({ length: 3 - (colIndex % 2) }).map((_, cardIndex) => (
              <div
                key={cardIndex}
                className="p-3 rounded-md border border-border bg-card shadow-subtle space-y-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Skeleton className="w-6 h-6 rounded-full shrink-0" />
                    <Skeleton className="h-3.5 w-28" />
                  </div>
                  <Skeleton className="h-4 w-12 rounded" />
                </div>
                <div className="space-y-1">
                  <Skeleton className="h-2.5 w-36" />
                  <Skeleton className="h-2.5 w-20" />
                </div>
                <div className="pt-1 border-t border-border/40 flex items-center justify-between">
                  <Skeleton className="h-2.5 w-16" />
                  <Skeleton className="h-4 w-14 rounded-full" />
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Pipeline Table Rows Skeleton
 * Used in ApplicationPipelinePage list view
 */
export const PipelineTableSkeleton: React.FC<{ rowsCount?: number }> = ({
  rowsCount = 6,
}) => {
  return (
    <div className="divide-y divide-border/60">
      {Array.from({ length: rowsCount }).map((_, i) => (
        <div key={i} className="py-3 px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-[200px]">
            <Skeleton className="w-7 h-7 rounded-full shrink-0" />
            <div className="space-y-1">
              <Skeleton className="h-3.5 w-28" />
              <Skeleton className="h-2.5 w-36" />
            </div>
          </div>
          <Skeleton className="h-3 w-28 hidden md:block" />
          <Skeleton className="h-5 w-20 rounded-full" />
          <Skeleton className="h-4 w-14 rounded hidden lg:block" />
          <Skeleton className="h-3 w-24 hidden lg:block" />
          <Skeleton className="h-3 w-16 hidden sm:block" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-7 w-7 rounded" />
            <Skeleton className="h-7 w-7 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Candidate Detail Dialog Content Skeleton
 * Used in CandidateDetailDialog
 */
export const CandidateDetailSkeleton: React.FC = () => {
  return (
    <div className="space-y-5 animate-pulse py-2">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-3 border-b border-border/60">
        <div className="flex items-center gap-3">
          <Skeleton className="w-10 h-10 rounded-full shrink-0" />
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <Skeleton className="h-5 w-40" />
              <Skeleton className="h-4 w-12 rounded font-mono" />
            </div>
            <Skeleton className="h-3 w-48" />
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
      </div>

      {/* Match Score & Quick Stats banner */}
      <div className="p-3.5 rounded-lg border border-border bg-muted/40 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Skeleton className="w-9 h-9 rounded-md" />
          <div className="space-y-1">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-2.5 w-44" />
          </div>
        </div>
        <Skeleton className="h-7 w-16 rounded-full" />
      </div>

      {/* Tab Triggers */}
      <div className="flex items-center gap-2 border-b border-border pb-1">
        <Skeleton className="h-7 w-20 rounded" />
        <Skeleton className="h-7 w-28 rounded" />
        <Skeleton className="h-7 w-32 rounded" />
        <Skeleton className="h-7 w-20 rounded" />
      </div>

      {/* Tab Content Placeholder */}
      <div className="space-y-4 pt-1">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="p-2.5 rounded border border-border bg-card space-y-1">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-3.5 w-24" />
            </div>
          ))}
        </div>

        <div className="p-4 rounded-lg border border-border bg-card space-y-2.5">
          <Skeleton className="h-3.5 w-32" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-5/6" />
          <Skeleton className="h-3 w-4/6" />
        </div>
      </div>
    </div>
  );
};

/**
 * Interviews Table/Cards Skeleton
 * Used in InterviewsPage
 */
export const InterviewsListSkeleton: React.FC<{ count?: number }> = ({ count = 5 }) => {
  return (
    <div className="rounded-lg border border-border bg-card overflow-hidden divide-y divide-border">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="p-4 sm:px-5 sm:py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-2 min-w-0 flex-1">
            <div className="flex items-center gap-2.5">
              <Skeleton className="w-6 h-6 rounded-full shrink-0" />
              <Skeleton className="h-4 w-36" />
              <Skeleton className="h-4 w-20 rounded-full" />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <Skeleton className="h-3 w-32" />
              <Skeleton className="h-3 w-28" />
              <Skeleton className="h-3 w-36" />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-7 w-24 rounded" />
            <Skeleton className="h-7 w-16 rounded" />
            <Skeleton className="h-7 w-7 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Interviewers Grid Skeleton
 * Used in InterviewersPage
 */
export const InterviewersGridSkeleton: React.FC<{ count?: number }> = ({ count = 6 }) => {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="p-4 rounded-lg border border-border bg-card flex flex-col justify-between space-y-3"
        >
          <div className="space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <Skeleton className="w-8 h-8 rounded-full shrink-0" />
                <div className="space-y-1">
                  <Skeleton className="h-3.5 w-28" />
                  <Skeleton className="h-2.5 w-36" />
                </div>
              </div>
              <Skeleton className="h-4 w-10 rounded-full" />
            </div>

            <div className="flex items-center gap-2 pt-1">
              <Skeleton className="h-3 w-20" />
              <Skeleton className="h-3 w-24" />
            </div>

            <div className="flex flex-wrap gap-1.5 pt-1">
              <Skeleton className="h-5 w-14 rounded" />
              <Skeleton className="h-5 w-16 rounded" />
              <Skeleton className="h-5 w-12 rounded" />
            </div>
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between">
            <Skeleton className="h-6 w-24 rounded" />
            <div className="flex items-center gap-1.5">
              <Skeleton className="h-6 w-6 rounded" />
              <Skeleton className="h-6 w-6 rounded" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Org Members Table Skeleton
 * Used in OrgSettingsPage
 */
export const OrgMembersSkeleton: React.FC<{ count?: number }> = ({ count = 4 }) => {
  return (
    <div className="divide-y divide-border">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="px-5 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3 min-w-0">
            <Skeleton className="w-8 h-8 rounded-full shrink-0" />
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2">
                <Skeleton className="h-3.5 w-28" />
                <Skeleton className="h-4 w-14 rounded-full" />
              </div>
              <Skeleton className="h-2.5 w-36" />
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="h-7 w-20 rounded" />
            <Skeleton className="h-7 w-7 rounded" />
          </div>
        </div>
      ))}
    </div>
  );
};

/**
 * Profile Page Skeleton
 * Used in ProfilePage
 */
export const ProfilePageSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
      {/* Left: Profile Form Card */}
      <div className="lg:col-span-2 rounded-lg border border-border bg-card p-5 space-y-5">
        <div className="flex items-center justify-between border-b border-border/60 pb-3">
          <div className="space-y-1">
            <Skeleton className="h-4 w-36" />
            <Skeleton className="h-3 w-56" />
          </div>
          <Skeleton className="h-7 w-24 rounded" />
        </div>

        {/* Avatar area */}
        <div className="flex items-center gap-4">
          <Skeleton className="w-16 h-16 rounded-full shrink-0" />
          <div className="space-y-1.5">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-2.5 w-44" />
          </div>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-20" />
            <Skeleton className="h-8 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-24" />
            <Skeleton className="h-8 w-full" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="h-3 w-28" />
            <Skeleton className="h-8 w-full" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Skeleton className="h-3 w-16" />
          <Skeleton className="h-20 w-full" />
        </div>
      </div>

      {/* Right: Account & Org Info */}
      <div className="space-y-5">
        <div className="rounded-lg border border-border bg-card p-5 space-y-4">
          <Skeleton className="h-4 w-32" />
          <div className="space-y-3">
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-16" />
              <Skeleton className="h-3.5 w-32" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-20" />
              <Skeleton className="h-3.5 w-24" />
            </div>
            <div className="space-y-1">
              <Skeleton className="h-2.5 w-28" />
              <Skeleton className="h-3.5 w-40" />
            </div>
          </div>
        </div>

        <div className="rounded-lg border border-border bg-card p-5 space-y-3">
          <Skeleton className="h-4 w-28" />
          <Skeleton className="h-3 w-full" />
          <Skeleton className="h-3 w-4/5" />
        </div>
      </div>
    </div>
  );
};
