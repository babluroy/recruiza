"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  RobotIcon,
  CalendarCheckIcon,
  ShareNetworkIcon,
  CheckCircleIcon,
  ClockIcon,
  LinkIcon,
  FileTextIcon,
  VideoCameraIcon,
  ListChecksIcon,
  UsersThreeIcon,
  ArrowRightIcon,
  ArrowDownIcon,
  PlayIcon,
  PauseIcon,
} from "./PhosphorIcons";
import { usePrefersReducedMotion } from "./MotionPrimitives";

const STEP_DURATION_MS = 2800;

const easeStepProgress = (t: number) => {
  const clamped = Math.min(1, Math.max(0, t));
  return 1 - Math.pow(1 - clamped, 1.25);
};

const STAGE_LABELS = [
  "01/04 · Candidate applies",
  "02/04 · AI screens resume",
  "03/04 · Round 1 scheduled",
  "04/04 · Scorecard & offer",
];

const MOBILE_RAIL_STEPS = [
  { num: "01", label: "Apply" },
  { num: "02", label: "Screen" },
  { num: "03", label: "Book" },
  { num: "04", label: "Offer" },
];

const OUTCOME_PATHS = [
  {
    label: "AI Accepted",
    detail: "Auto schedules Round 1",
    dotClass: "bg-emerald-600 dark:bg-emerald-400",
  },
  {
    label: "Review Needed",
    detail: "Flagged for human check",
    dotClass: "bg-amber-600 dark:bg-amber-400",
  },
  {
    label: "AI Rejected",
    detail: "Override in pipeline anytime",
    dotClass: "bg-rose-600 dark:bg-rose-400",
  },
];

interface FlowConnectorProps {
  index: number;
  activeStep: number;
  isAnimating: boolean;
}

function FlowConnector({ index, activeStep, isAnimating }: FlowConnectorProps) {
  const isFlowing = activeStep === index;
  const isCompleted = activeStep > index;

  return (
    <div
      aria-hidden="true"
      className="relative flex items-center justify-center py-2 lg:py-0 lg:w-14 shrink-0"
    >
      {/* Desktop horizontal connecting track */}
      <span className="hidden lg:block absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] rounded-full bg-border overflow-hidden">
        {isCompleted && (
          <span className="block h-full w-full bg-primary/45 motion-weighted transition-opacity duration-300" />
        )}
        {isFlowing && (
          <span
            className="block h-full w-1/2 rounded-full bg-primary animate-flow-travel-x"
            style={{ animationPlayState: isAnimating ? "running" : "paused" }}
          />
        )}
      </span>

      {/* Mobile vertical connecting track */}
      <span className="lg:hidden absolute inset-y-0 left-1/2 -translate-x-1/2 w-[2px] rounded-full bg-border overflow-hidden">
        {isCompleted && (
          <span className="block w-full h-full bg-primary/45 motion-weighted transition-opacity duration-300" />
        )}
        {isFlowing && (
          <span
            className="block w-full h-1/2 rounded-full bg-primary animate-flow-travel-y"
            style={{ animationPlayState: isAnimating ? "running" : "paused" }}
          />
        )}
      </span>

      <span className="relative z-10 rounded-full bg-card">
        <span
          className={`w-7 h-7 shrink-0 rounded-full border flex items-center justify-center motion-weighted transition-colors duration-300 ${isFlowing
            ? "border-primary bg-primary text-primary-foreground shadow-sm"
            : isCompleted
              ? "border-primary/40 bg-primary/10 text-primary"
              : "border-border bg-background text-muted-foreground"
            }`}
        >
          <ArrowDownIcon className="w-3.5 h-3.5 lg:hidden" />
          <ArrowRightIcon className="w-3.5 h-3.5 hidden lg:block" />
        </span>
      </span>
    </div>
  );
}

export function HeroWorkspacePreview() {
  const prefersReduced = usePrefersReducedMotion();
  const [activeStep, setActiveStep] = useState(0);
  const [isPlaying, setIsPlaying] = useState(true);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);

  const containerRef = useRef<HTMLDivElement>(null);
  const cardProgressRefs = useRef<(HTMLSpanElement | null)[]>([null, null, null, null]);
  const railProgressRefs = useRef<(HTMLSpanElement | null)[]>([null, null, null, null]);
  const elapsedRef = useRef(0);
  const lastFrameRef = useRef<number | null>(null);

  const userPlaying = isPlaying && !prefersReduced;
  const effectivePlaying = userPlaying && isInView && isTabVisible;

  useEffect(() => {
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.1 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  useEffect(() => {
    const syncBars = (activeProgress: number) => {
      for (let i = 0; i < 4; i++) {
        const scale =
          i < activeStep
            ? 1
            : i > activeStep
              ? 0
              : prefersReduced
                ? 1
                : easeStepProgress(activeProgress);
        const transform = `scaleX(${scale.toFixed(4)})`;

        const cardBar = cardProgressRefs.current[i];
        if (cardBar) {
          cardBar.style.transform = transform;
        }
        const railBar = railProgressRefs.current[i];
        if (railBar) {
          railBar.style.transform = transform;
        }
      }
    };

    syncBars(elapsedRef.current / STEP_DURATION_MS);

    if (!effectivePlaying) {
      lastFrameRef.current = null;
      return;
    }

    let rafId = 0;

    const tick = (now: number) => {
      if (lastFrameRef.current === null) {
        lastFrameRef.current = now;
      }
      const delta = Math.min(64, Math.max(0, now - lastFrameRef.current));
      lastFrameRef.current = now;

      elapsedRef.current += delta;

      if (elapsedRef.current >= STEP_DURATION_MS) {
        elapsedRef.current = 0;
        lastFrameRef.current = null;
        syncBars(1);
        setActiveStep((prev) => (prev + 1) % 4);
        return;
      }

      syncBars(elapsedRef.current / STEP_DURATION_MS);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);

    return () => {
      window.cancelAnimationFrame(rafId);
      lastFrameRef.current = null;
    };
  }, [activeStep, effectivePlaying, prefersReduced]);

  const handleSelectStep = (idx: number) => {
    elapsedRef.current = 0;
    lastFrameRef.current = null;
    setActiveStep(idx);
  };

  const cardClass = (index: number) => {
    const isActive = activeStep === index;
    const isCompleted = activeStep > index;

    if (isActive) {
      return "relative rounded-xl border border-primary ring-2 ring-primary/15 bg-background p-4 flex flex-col justify-between gap-4 lg:-translate-y-0.5 shadow-sm motion-weighted transition-[border-color,box-shadow,transform,opacity] duration-300 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
    }
    if (isCompleted) {
      return "relative rounded-xl border border-primary/35 bg-background p-4 flex flex-col justify-between gap-4 motion-weighted transition-[border-color,box-shadow,transform,opacity] duration-300 lg:hover:-translate-y-0.5 hover:border-primary/60 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
    }
    return "relative rounded-xl border border-border bg-background/75 opacity-85 hover:opacity-100 p-4 flex flex-col justify-between gap-4 motion-weighted transition-[border-color,box-shadow,transform,opacity] duration-300 lg:hover:-translate-y-0.5 hover:border-primary/40 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring";
  };

  const iconClass = (index: number) => {
    const isActive = activeStep === index;
    const isCompleted = activeStep > index;

    if (isActive) {
      return "w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0 motion-weighted transition-colors duration-300";
    }
    if (isCompleted) {
      return "w-8 h-8 rounded-lg border border-primary/30 bg-primary/15 text-primary flex items-center justify-center shrink-0 motion-weighted transition-colors duration-300";
    }
    return "w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0 motion-weighted transition-colors duration-300";
  };

  const stepProgressBar = (index: number) => {
    const isActive = activeStep === index;
    const isCompleted = activeStep > index;

    return (
      <div
        aria-hidden="true"
        className="mt-1 h-[3px] w-full rounded-full bg-primary/12 overflow-hidden"
      >
        <span
          ref={(el) => {
            cardProgressRefs.current[index] = el;
          }}
          className={`block h-full w-full rounded-full flow-bar-fill transition-colors duration-300 ${isActive
            ? "bg-primary"
            : isCompleted
              ? "bg-primary/40"
              : "bg-transparent"
            }`}
        />
      </div>
    );
  };

  const stepBadge = (index: number, num: string) => {
    const isActive = activeStep === index;
    const isCompleted = activeStep > index;

    return (
      <div className="flex items-center gap-1.5">
        {isActive && (
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-medium text-primary">
            <span className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
            <span>Active</span>
          </span>
        )}
        {isCompleted && (
          <CheckCircleIcon className="w-3.5 h-3.5 text-primary" />
        )}
        <span
          className={`font-mono caption-3 tabular-nums ${isActive || isCompleted ? "text-primary" : "text-muted-foreground"
            }`}
        >
          {num}
        </span>
      </div>
    );
  };

  return (
    <div
      ref={containerRef}
      className="relative z-10 w-full max-w-[1400px] mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6"
    >
      {/* Flow Header with Live Stage Cursor & Play/Pause */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse shrink-0" />
          <p className="caption-3 text-foreground">Hiring flow</p>
          <span className="caption-4 text-muted-foreground">
            Senior Product Engineer · Sample candidate journey
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto">
          <span className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 caption-4 text-primary font-mono tabular-nums">
            {STAGE_LABELS[activeStep]}
          </span>
          <button
            type="button"
            onClick={() => setIsPlaying((prev) => !prev)}
            aria-label={userPlaying ? "Pause hiring flow animation" : "Play hiring flow animation"}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-secondary px-2.5 py-1 caption-4 text-foreground hover:bg-muted motion-weighted transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            {userPlaying ? (
              <>
                <PauseIcon className="w-3 h-3" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <PlayIcon className="w-3 h-3" />
                <span>Play</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Compact Mobile 4-Step Progress Rail */}
      <div className="grid grid-cols-4 gap-1.5 lg:hidden" role="tablist" aria-label="Hiring flow steps">
        {MOBILE_RAIL_STEPS.map((item, idx) => {
          const isActive = activeStep === idx;
          const isCompleted = activeStep > idx;
          return (
            <button
              key={item.num}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => handleSelectStep(idx)}
              className={`rounded-lg border px-2.5 py-2 text-left transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${isActive
                ? "border-primary bg-primary/10 text-primary"
                : isCompleted
                  ? "border-primary/30 bg-background text-foreground"
                  : "border-border bg-background text-muted-foreground"
                }`}
            >
              <span className="block font-mono text-[10px] leading-none opacity-80">
                {item.num}
              </span>
              <span className="block text-xs font-medium mt-1 truncate">{item.label}</span>
              <div
                aria-hidden="true"
                className="mt-2 h-[3px] w-full rounded-full bg-primary/12 overflow-hidden"
              >
                <span
                  ref={(el) => {
                    railProgressRefs.current[idx] = el;
                  }}
                  className={`block h-full w-full rounded-full flow-bar-fill transition-colors duration-300 ${isActive
                    ? "bg-primary"
                    : isCompleted
                      ? "bg-primary/40"
                      : "bg-transparent"
                    }`}
                />
              </div>
            </button>
          );
        })}
      </div>

      {/* Four Step Connected Visual Flow */}
      <div className="flex flex-col lg:grid lg:grid-cols-[1fr_auto_1fr_auto_1fr_auto_1fr] lg:items-stretch gap-1 lg:gap-2">
        {/* Step 01: Share & Apply */}
        <button
          type="button"
          onClick={() => handleSelectStep(0)}
          aria-pressed={activeStep === 0}
          className={cardClass(0)}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <span className={iconClass(0)}>
                <ShareNetworkIcon className="w-4 h-4" />
              </span>
              {stepBadge(0, "01")}
            </div>
            <div className="space-y-1">
              <p className="title-4 text-foreground">Create &amp; share job</p>
              <p className="caption-5 text-muted-foreground">
                Create a role and share its direct apply link.
              </p>
            </div>
          </div>

          <div className="space-y-2 w-full">
            <div className="h-px bg-border" aria-hidden="true" />
            <div className="rounded-lg bg-secondary px-3 py-2 flex items-center gap-2 min-w-0">
              <LinkIcon className="w-4 h-4 text-primary shrink-0" />
              <span className="font-mono caption-5 text-foreground truncate">
                Apply Link
              </span>
            </div>
            <div className="flex items-center gap-2 caption-5 text-muted-foreground">
              <FileTextIcon className="w-4 h-4 text-primary shrink-0" />
              <span className="truncate">Alex_resume.pdf</span>
            </div>
            <div className="flex items-center gap-2 caption-5 text-muted-foreground">
              <ClockIcon className="w-4 h-4 text-primary shrink-0" />
              <span>Preferred slots picked</span>
            </div>
            {stepProgressBar(0)}
          </div>
        </button>

        <FlowConnector index={0} activeStep={activeStep} isAnimating={effectivePlaying} />

        {/* Step 02: AI Screening */}
        <button
          type="button"
          onClick={() => handleSelectStep(1)}
          aria-pressed={activeStep === 1}
          className={cardClass(1)}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <span className={iconClass(1)}>
                <RobotIcon className="w-4 h-4" />
              </span>
              {stepBadge(1, "02")}
            </div>
            <div className="space-y-1">
              <p className="title-4 text-foreground">Auto screen on apply</p>
              <p className="caption-5 text-muted-foreground">
                Screens incoming resumes against criteria automatically.
              </p>
            </div>
          </div>

          <div className="space-y-2 w-full">
            <div className="h-px bg-border" aria-hidden="true" />
            <div className="flex items-center justify-between gap-2">
              <span className="caption-3 text-foreground truncate">Alex</span>
              <span className="font-mono caption-3 text-primary tabular-nums shrink-0">
                8.7 / 10
              </span>
            </div>
            <div className="flex flex-wrap gap-1">
              {["TypeScript", "Node.js", "PostgreSQL"].map((skill) => (
                <span
                  key={skill}
                  className="rounded-full bg-secondary px-2 py-0.5 caption-5 text-foreground"
                >
                  {skill}
                </span>
              ))}
            </div>
            <div>
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-600/20 bg-emerald-50 dark:bg-emerald-950/40 px-2 py-0.5 caption-4 text-emerald-800 dark:text-emerald-300">
                <CheckCircleIcon className="w-3 h-3 shrink-0" />
                <span>AI Accepted</span>
              </span>
            </div>
            {stepProgressBar(1)}
          </div>
        </button>

        <FlowConnector index={1} activeStep={activeStep} isAnimating={effectivePlaying} />

        {/* Step 03: Auto Scheduling */}
        <button
          type="button"
          onClick={() => handleSelectStep(2)}
          aria-pressed={activeStep === 2}
          className={cardClass(2)}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <span className={iconClass(2)}>
                <CalendarCheckIcon className="w-4 h-4" />
              </span>
              {stepBadge(2, "03")}
            </div>
            <div className="space-y-1">
              <p className="title-4 text-foreground">Auto Schedule Round 1</p>
              <p className="caption-5 text-muted-foreground">
                Matches qualified applicants to open panel slots.
              </p>
            </div>
          </div>

          <div className="space-y-2 w-full">
            <div className="h-px bg-border" aria-hidden="true" />
            <div className="rounded-lg bg-secondary px-3 py-2 space-y-0.5">
              <p className="font-mono caption-3 text-foreground tabular-nums">Thu · 10:00 AM</p>
              <p className="caption-5 text-muted-foreground truncate">Rubio · Staff Engineer</p>
            </div>
            <div className="flex items-center gap-2 caption-5 text-muted-foreground">
              <VideoCameraIcon className="w-4 h-4 text-primary shrink-0" />
              <span>Video room link ready</span>
            </div>
            <div className="flex items-center gap-2 caption-5 text-muted-foreground">
              <CheckCircleIcon className="w-4 h-4 text-primary shrink-0" />
              <span>Calendar invite sent</span>
            </div>
            {stepProgressBar(2)}
          </div>
        </button>

        <FlowConnector index={2} activeStep={activeStep} isAnimating={effectivePlaying} />

        {/* Step 04: Scorecard & Decision */}
        <button
          type="button"
          onClick={() => handleSelectStep(3)}
          aria-pressed={activeStep === 3}
          className={cardClass(3)}
        >
          <div className="space-y-3 w-full">
            <div className="flex items-center justify-between gap-2">
              <span className={iconClass(3)}>
                <ListChecksIcon className="w-4 h-4" />
              </span>
              {stepBadge(3, "04")}
            </div>
            <div className="space-y-1">
              <p className="title-4 text-foreground">Scorecard &amp; offer</p>
              <p className="caption-5 text-muted-foreground">
                Panel submits ratings and HR sends final decision.
              </p>
            </div>
          </div>

          <div className="space-y-2 w-full">
            <div className="h-px bg-border" aria-hidden="true" />
            <div className="rounded-lg bg-secondary px-3 py-2 flex items-center justify-between gap-2">
              <span className="caption-5 text-muted-foreground">Round 1 rating</span>
              <span className="caption-3 text-emerald-800 dark:text-emerald-300">Excellent</span>
            </div>
            <div className="flex items-center gap-2 caption-5 text-muted-foreground">
              <UsersThreeIcon className="w-4 h-4 text-primary shrink-0" />
              <span>Recruiter review complete</span>
            </div>
            <div className="flex items-center gap-2 caption-5 text-muted-foreground">
              <CheckCircleIcon className="w-4 h-4 text-primary shrink-0" />
              <span>Ready to send offer</span>
            </div>
            {stepProgressBar(3)}
          </div>
        </button>
      </div>

      {/* Subtle Triage Paths Legend */}
      <div className="h-px bg-border" aria-hidden="true" />
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
        <p className="caption-4 text-muted-foreground">Every screening outcome stays visible:</p>
        <div className="flex flex-wrap items-center gap-4">
          {OUTCOME_PATHS.map((item) => (
            <div key={item.label} className="inline-flex items-center gap-2 caption-5">
              <span className={`w-2 h-2 rounded-full shrink-0 ${item.dotClass}`} />
              <span className="caption-4 text-foreground">{item.label}</span>
              <span className="text-muted-foreground">{item.detail}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
