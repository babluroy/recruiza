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
      // Job Post Statuses - High-contrast visual differentiation
      case 'published':
        return {
          label: 'Published',
          dot: 'bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.7)]',
          style: 'border-emerald-500/30 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60 font-semibold',
          icon: <Globe className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />,
        };
      case 'draft':
        return {
          label: 'Draft',
          dot: 'bg-amber-500 shadow-[0_0_6px_rgba(245,158,11,0.7)]',
          style: 'border-amber-500/35 bg-amber-50 text-amber-800 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60 font-semibold',
          icon: <FileEdit className="w-3 h-3 text-amber-600 dark:text-amber-400 shrink-0" />,
        };
      case 'closed':
        return {
          label: 'Closed',
          dot: 'bg-rose-500 shadow-[0_0_6px_rgba(244,63,94,0.7)]',
          style: 'border-rose-500/35 bg-rose-50 text-rose-700 dark:bg-rose-950/50 dark:text-rose-300 dark:border-rose-800/60 font-semibold',
          icon: <Archive className="w-3 h-3 text-rose-600 dark:text-rose-400 shrink-0" />,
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
          dot: 'bg-[#5E6AD2] animate-pulse',
          style: 'border-[#5E6AD2]/25 bg-[#5E6AD2]/10 text-[#5E6AD2] dark:border-[#818CF8]/30 dark:bg-[#818CF8]/10 dark:text-[#818CF8]',
          icon: null,
        };
      case 'ai_accepted':
        return {
          label: 'AI Accepted',
          dot: 'bg-emerald-500',
          style: 'border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40',
          icon: null,
        };
      case 'accepted':
        return {
          label: 'Accepted',
          dot: 'bg-emerald-500',
          style: 'border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40',
          icon: null,
        };
      case 'manual_review_needed':
      case 'in_review':
        return {
          label: 'Review Needed',
          dot: 'bg-amber-500',
          style: 'border-amber-500/20 bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400 dark:border-amber-800/40',
          icon: null,
        };
      case 'interviewing':
        return {
          label: 'Interviewing',
          dot: 'bg-[#5E6AD2]',
          style: 'border-[#5E6AD2]/20 bg-[#5E6AD2]/10 text-[#5E6AD2] dark:border-[#818CF8]/30 dark:bg-[#818CF8]/10 dark:text-[#818CF8]',
          icon: null,
        };
      case 'offered':
        return {
          label: 'Offered',
          dot: 'bg-emerald-600',
          style: 'border-emerald-500/20 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-400 dark:border-emerald-800/40',
          icon: null,
        };
      case 'hired':
        return {
          label: 'Hired',
          dot: 'bg-emerald-500',
          style: 'border-emerald-500/25 bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50 font-semibold',
          icon: null,
        };
      case 'ai_rejected':
      case 'rejected':
        return {
          label: 'Rejected',
          dot: 'bg-red-500',
          style: 'border-red-500/20 bg-red-50 text-red-700 dark:bg-red-950/40 dark:text-red-400 dark:border-red-800/40',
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
