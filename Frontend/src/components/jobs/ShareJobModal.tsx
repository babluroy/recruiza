import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '../ui/dialog';
import { Button } from '../ui/button';
import { JobPost } from '../../types';
import {
  Share2,
  Copy,
  Check,
  Linkedin,
  Twitter,
  Send,
  Mail,
  MessageCircle,
  ExternalLink,
  Edit3,
} from 'lucide-react';

import { UsersRoundCollaboration } from '@/components/icons';

interface ShareJobModalProps {
  job: JobPost | null;
  isOpen: boolean;
  onClose: () => void;
  companyName?: string;
}

export const generateJobShareCaption = (
  job: JobPost,
  companyName?: string,
  applyUrl?: string
): string => {
  const url = applyUrl || `${window.location.origin}/apply/${job.id}`;
  const title = job.title;
  const company = companyName || 'Our Team';
  const location = job.location?.trim() || 'Remote / Flexible';
  const exp =
    job.minExperienceYears !== undefined && job.minExperienceYears !== null
      ? job.minExperienceYears === 0
        ? 'Any experience level'
        : `${job.minExperienceYears}+ Years Experience`
      : 'Any experience level';
  const type = job.employmentType || 'Full Time';
  const salary = !job.hideSalary && job.salary ? job.salary : null;
  const skills = job.skills
    ? job.skills
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .slice(0, 5)
      .join(', ')
    : '';
  const deadline = job.applicationDeadline
    ? new Date(job.applicationDeadline).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    })
    : null;

  const tag = title.replace(/[^a-zA-Z0-9]/g, '');

  let caption = `🚀 We're Hiring: ${title}!\n\n`;
  if (company) {
    caption += `🏢 Company: ${company}\n`;
  }
  caption += `📍 Location: ${location}\n`;
  caption += `💼 Job Type: ${type}\n`;
  caption += `🎯 Experience: ${exp}\n`;
  if (salary) {
    caption += `💰 Compensation: ${salary}\n`;
  }
  if (skills) {
    caption += `🔑 Key Skills: ${skills}\n`;
  }
  if (deadline) {
    caption += `📅 Application Deadline: ${deadline}\n`;
  }
  caption += `\nInterested in joining our team? Apply directly through our careers portal:\n`;
  caption += `👉 ${url}\n\n`;
  caption += `#Hiring #JobOpportunity #${tag} #TechCareers #Recruiting`;

  return caption;
};

export const ShareJobModal: React.FC<ShareJobModalProps> = ({
  job,
  isOpen,
  onClose,
  companyName,
}) => {
  if (!job) return null;

  const applyUrl = `${window.location.origin}/apply/${job.id}`;
  const defaultCaption = useMemo(
    () => generateJobShareCaption(job, companyName, applyUrl),
    [job, companyName, applyUrl]
  );

  const [caption, setCaption] = useState(defaultCaption);
  const [copiedCaption, setCopiedCaption] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    setCaption(defaultCaption);
    setIsEditing(false);
    setNotice(null);
  }, [defaultCaption, isOpen]);

  const handleCopyCaption = () => {
    navigator.clipboard.writeText(caption);
    setCopiedCaption(true);
    setNotice('Caption copied to clipboard!');
    setTimeout(() => {
      setCopiedCaption(false);
      setNotice(null);
    }, 2500);
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(applyUrl);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2000);
  };

  const canNativeShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  const handleNativeShare = async () => {
    if (!navigator.share) return;
    try {
      await navigator.share({
        title: `🚀 We're Hiring: ${job.title} at ${companyName || 'Our Team'}`,
        text: caption,
        url: applyUrl,
      });
    } catch {
      // User dismissed share dialog
    }
  };

  const handleShareLinkedIn = () => {
    navigator.clipboard.writeText(caption);
    setNotice('Content embedded in URL & copied to clipboard for LinkedIn!');

    const title = `🚀 We're Hiring: ${job.title} at ${companyName || 'Our Team'}`;
    const summary = caption.slice(0, 500);
    const source = companyName || 'Careers';

    // Both LinkedIn modern share-offsite and shareArticle with title, summary, source URL parameters
    const linkedInUrl = `https://www.linkedin.com/shareArticle?mini=true&url=${encodeURIComponent(
      applyUrl
    )}&title=${encodeURIComponent(title)}&summary=${encodeURIComponent(
      summary
    )}&source=${encodeURIComponent(source)}`;

    window.open(linkedInUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareWhatsApp = () => {
    const text = `${caption}\n\n👉 Apply here: ${applyUrl}`;
    const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(text)}`;
    window.open(whatsappUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareTwitter = () => {
    const tweetText = `🚀 We're hiring: ${job.title} at ${companyName || 'our team'}!\n📍 ${job.location || 'Remote'
      }\n\nApply directly:`;
    const twitterUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
      tweetText
    )}&url=${encodeURIComponent(applyUrl)}`;
    window.open(twitterUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareFacebook = () => {
    const facebookUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
      applyUrl
    )}&quote=${encodeURIComponent(caption)}`;
    window.open(facebookUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareTelegram = () => {
    const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
      applyUrl
    )}&text=${encodeURIComponent(caption)}`;
    window.open(telegramUrl, '_blank', 'noopener,noreferrer');
  };

  const handleShareEmail = () => {
    const subject = `Job Opportunity: ${job.title} at ${companyName || 'Our Team'}`;
    const body = `${caption}\n\nApply here: ${applyUrl}`;
    const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(
      body
    )}`;
    window.location.href = mailtoUrl;
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-xl p-5 sm:p-6 rounded-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="pb-3 border-b border-border/60">
          <div className="flex items-center gap-2 text-primary font-semibold text-xs tracking-wider uppercase">
            <Share2 className="w-4 h-4" />
            <span>Social & Platform Share</span>
          </div>
          <DialogTitle className="text-lg sm:text-xl font-bold tracking-tight text-foreground mt-1">
            Share &ldquo;{job.title}&rdquo;
          </DialogTitle>
          <DialogDescription className="text-xs text-muted-foreground">
            Share this role directly to LinkedIn, WhatsApp, X, or copy the pre-built caption with all job details.
          </DialogDescription>
        </DialogHeader>

        {notice && (
          <div className="p-3 rounded-xl border border-primary/30 bg-primary/10 text-primary text-xs flex items-center justify-between animate-in fade-in">
            <div className="flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0 text-emerald-500" />
              <span className="font-medium">{notice}</span>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="text-xs font-bold px-1 hover:opacity-75"
            >
              ✕
            </button>
          </div>
        )}

        {/* 1-Click Social Platforms Grid */}
        <div className="space-y-2 pt-1">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <UsersRoundCollaboration className="w-3.5 h-3.5 text-primary" />
              <span>Share Directly to Platform</span>
            </label>
            {canNativeShare && (
              <button
                type="button"
                onClick={handleNativeShare}
                className="text-[11px] text-primary hover:underline font-semibold flex items-center gap-1 cursor-pointer"
              >
                <Share2 className="w-3 h-3" />
                <span>Device Share</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {/* LinkedIn */}
            <button
              type="button"
              onClick={handleShareLinkedIn}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-blue-500/30 bg-blue-500/10 hover:bg-blue-500/15 text-blue-600 dark:text-blue-400 font-semibold text-xs transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Share to LinkedIn with pre-loaded content from URL parameters"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                <Linkedin className="w-4 h-4" />
              </div>
              <div className="text-left truncate">
                <div className="leading-tight">LinkedIn</div>
                <div className="text-[10px] text-muted-foreground font-normal">URL Content Added</div>
              </div>
            </button>

            {/* WhatsApp */}
            <button
              type="button"
              onClick={handleShareWhatsApp}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 hover:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-semibold text-xs transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Share pre-filled message on WhatsApp"
            >
              <div className="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div className="text-left truncate">
                <div className="leading-tight">WhatsApp</div>
                <div className="text-[10px] text-muted-foreground font-normal">Send Chat</div>
              </div>
            </button>

            {/* Twitter / X */}
            <button
              type="button"
              onClick={handleShareTwitter}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-border bg-card hover:bg-muted/80 text-foreground font-semibold text-xs transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Share on X (Twitter)"
            >
              <div className="w-7 h-7 rounded-lg bg-black dark:bg-white text-white dark:text-black flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                <Twitter className="w-4 h-4" />
              </div>
              <div className="text-left truncate">
                <div className="leading-tight">X / Twitter</div>
                <div className="text-[10px] text-muted-foreground font-normal">Tweet Role</div>
              </div>
            </button>

            {/* Facebook */}
            <button
              type="button"
              onClick={handleShareFacebook}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-blue-600/30 bg-blue-600/10 hover:bg-blue-600/15 text-blue-700 dark:text-blue-300 font-semibold text-xs transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Share on Facebook with pre-filled quote"
            >
              <div className="w-7 h-7 rounded-lg bg-blue-700 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform font-bold text-sm">
                f
              </div>
              <div className="text-left truncate">
                <div className="leading-tight">Facebook</div>
                <div className="text-[10px] text-muted-foreground font-normal">Share Quote</div>
              </div>
            </button>

            {/* Telegram */}
            <button
              type="button"
              onClick={handleShareTelegram}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-sky-500/30 bg-sky-500/10 hover:bg-sky-500/15 text-sky-600 dark:text-sky-400 font-semibold text-xs transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Share on Telegram"
            >
              <div className="w-7 h-7 rounded-lg bg-sky-500 text-white flex items-center justify-center shrink-0 shadow-xs group-hover:scale-105 transition-transform">
                <Send className="w-3.5 h-3.5" />
              </div>
              <div className="text-left truncate">
                <div className="leading-tight">Telegram</div>
                <div className="text-[10px] text-muted-foreground font-normal">Broadcast</div>
              </div>
            </button>

            {/* Email */}
            <button
              type="button"
              onClick={handleShareEmail}
              className="flex items-center gap-2.5 p-2.5 rounded-xl border border-border bg-card hover:bg-muted/80 text-foreground font-semibold text-xs transition-all shadow-2xs hover:shadow-xs cursor-pointer group"
              title="Send via Email"
            >
              <div className="w-7 h-7 rounded-lg bg-muted text-foreground flex items-center justify-center shrink-0 border border-border group-hover:scale-105 transition-transform">
                <Mail className="w-4 h-4" />
              </div>
              <div className="text-left truncate">
                <div className="leading-tight">Email</div>
                <div className="text-[10px] text-muted-foreground font-normal">Mail Draft</div>
              </div>
            </button>
          </div>
        </div>

        {/* Pre-built Caption Section */}
        <div className="space-y-2 pt-2 border-t border-border/60">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
              <span>Pre-Built Caption</span>
            </label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setIsEditing(!isEditing)}
                className="h-7 px-2 text-xs gap-1 text-muted-foreground hover:text-foreground"
              >
                <Edit3 className="w-3 h-3" />
                <span>{isEditing ? 'Done' : 'Edit'}</span>
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopyCaption}
                className="h-7 px-2.5 text-xs gap-1 font-semibold border-primary/30 text-primary hover:bg-primary/10"
              >
                {copiedCaption ? (
                  <>
                    <Check className="w-3 h-3 text-emerald-500" />
                    <span className="text-emerald-500">Caption Copied!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3 h-3" />
                    <span>Copy Caption</span>
                  </>
                )}
              </Button>
            </div>
          </div>

          {isEditing ? (
            <textarea
              value={caption}
              onChange={(e) => setCaption(e.target.value)}
              rows={8}
              className="w-full text-xs font-mono p-3 rounded-xl border border-border bg-muted/30 text-foreground focus:outline-none focus:ring-1 focus:ring-primary leading-relaxed resize-none"
            />
          ) : (
            <div className="p-3.5 rounded-xl border border-border/80 bg-muted/20 text-xs text-foreground font-mono whitespace-pre-wrap leading-relaxed max-h-44 overflow-y-auto select-all">
              {caption}
            </div>
          )}
        </div>

        {/* Candidate Apply Link Direct Box */}
        <div className="p-3 rounded-xl border border-border/80 bg-muted/30 flex items-center justify-between gap-3 text-xs">
          <div className="min-w-0 flex-1 flex items-center gap-2">
            <ExternalLink className="w-3.5 h-3.5 text-primary shrink-0" />
            <span className="text-muted-foreground shrink-0 hidden sm:inline">Apply URL:</span>
            <span className="font-mono text-primary truncate">{applyUrl}</span>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleCopyLink}
            className="h-7 px-2 text-xs gap-1 shrink-0 text-foreground"
          >
            {copiedLink ? (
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
      </DialogContent>
    </Dialog>
  );
};
