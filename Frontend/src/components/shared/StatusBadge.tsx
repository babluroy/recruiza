import React from 'react';
import { ApplicationStatus, JobStatus } from '../../types';
import { Globe, FileEdit, Archive } from 'lucide-react';

interface StatusBadgeProps {
  status: ApplicationStatus | JobStatus | string;
  showDot?: boolean;
  showIcon?: boolean;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  showDot = true,
  showIcon = true,
  className,
}) => {
  const getStatusConfig = () => {
    switch (status) {
      // Job Post Statuses
      case 'published':
        return {
          label: 'Published',
          dot: 'bg-emerald-600 dark:bg-emerald-400',
          style: 'border-emerald-600/20 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40 font-medium',
          icon: <Globe className="w-3 h-3 text-emerald-700 dark:text-emerald-400 shrink-0" />,
        };
      case 'draft':
        return {
          label: 'Draft',
          dot: 'bg-amber-600 dark:bg-amber-400',
          style: 'border-amber-600/20 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40 font-medium',
          icon: <FileEdit className="w-3 h-3 text-amber-700 dark:text-amber-400 shrink-0" />,
        };
      case 'closed':
        return {
          label: 'Closed',
          dot: 'bg-zinc-500',
          style: 'border-zinc-300 bg-zinc-100 text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300 dark:border-zinc-700 font-medium',
          icon: <Archive className="w-3 h-3 text-zinc-600 dark:text-zinc-400 shrink-0" />,
        };

      // Candidate Application Statuses
      case 'applied':
        return {
          label: 'Applied',
          dot: 'bg-zinc-400',
          style: 'border-border bg-secondary text-secondary-foreground',
          icon: null,
        };
      case 'screening':
      case 'ai_in_progress':
        return {
          label: 'AI Screening',
          dot: 'bg-primary',
          style: 'border-primary/20 bg-primary/10 text-primary dark:text-primary-foreground font-medium',
          icon: null,
        };
      case 'ai_accepted':
        return {
          label: 'AI Accepted',
          dot: 'bg-emerald-600 dark:bg-emerald-400',
          style: 'border-emerald-600/20 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40 font-medium',
          icon: null,
        };
      case 'accepted':
        return {
          label: 'Accepted',
          dot: 'bg-emerald-600 dark:bg-emerald-400',
          style: 'border-emerald-600/20 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40 font-medium',
          icon: null,
        };
      case 'manual_review_needed':
      case 'in_review':
        return {
          label: 'Review Needed',
          dot: 'bg-amber-600 dark:bg-amber-400',
          style: 'border-amber-600/25 bg-amber-50 text-amber-800 dark:bg-amber-950/40 dark:text-amber-300 dark:border-amber-800/40 font-medium',
          icon: null,
        };
      case 'interviewing':
        return {
          label: 'Interviewing',
          dot: 'bg-primary',
          style: 'border-primary/20 bg-primary/10 text-primary dark:text-primary-foreground font-medium',
          icon: null,
        };
      case 'offered':
        return {
          label: 'Offered',
          dot: 'bg-emerald-600 dark:bg-emerald-400',
          style: 'border-emerald-600/20 bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-300 dark:border-emerald-800/40 font-medium',
          icon: null,
        };
      case 'hired':
        return {
          label: 'Hired',
          dot: 'bg-emerald-700 dark:bg-emerald-400',
          style: 'border-emerald-600/30 bg-emerald-100/80 text-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-800/50 font-semibold',
          icon: null,
        };
      case 'ai_rejected':
      case 'rejected':
        return {
          label: 'Rejected',
          dot: 'bg-rose-500',
          style: 'border-rose-500/20 bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300 dark:border-rose-800/40 font-medium',
          icon: null,
        };
      default:
        return {
          label: String(status),
          dot: 'bg-zinc-400',
          style: 'border-border text-muted-foreground bg-transparent',
          icon: null,
        };
    }
  };

  const { label, dot, style, icon } = getStatusConfig();

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium leading-none whitespace-nowrap select-none ${style} ${className || ''}`}
    >
      {showIcon && icon ? (
        icon
      ) : showDot ? (
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${dot}`} />
      ) : null}
      <span>{label}</span>
    </span>
  );
};
