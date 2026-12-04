"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { RevealSection, StaggerGroup } from "./MotionPrimitives";
import {
  KanbanIcon,
  MagnifyingGlassIcon,
  ShareNetworkIcon,
  XIcon,
} from "./PhosphorIcons";

interface ProductScreen {
  id: string;
  title: string;
  description: string;
  src: string;
  alt: string;
  highlights: string[];
  icon: "kanban" | "jobs";
}

const PRODUCT_SCREENS: ProductScreen[] = [
  {
    id: "pipeline",
    title: "Candidate Pipeline & ATS",
    description:
      "Track every applicant across screening, review, interviews, and offers with AI fit scores and round status.",
    src: "/screenshots/candidate-pipeline-ats.png",
    alt: "Recruiza Candidate Pipeline and ATS Kanban board showing AI fit scores, interview rounds, and hiring decisions",
    highlights: ["AI fit scores", "Board & List views", "Round tracking"],
    icon: "kanban",
  },
  {
    id: "jobs",
    title: "Job Postings",
    description:
      "Publish roles with custom interview rounds, qualification criteria, deadlines, and shareable apply links.",
    src: "/screenshots/job-postings.png",
    alt: "Recruiza Job Postings workspace showing published roles, interview rounds, deadlines, and shareable apply links",
    highlights: ["Direct apply links", "Custom rounds", "Role status filters"],
    icon: "jobs",
  },
];

export function ProductPreviewSection() {
  const [expanded, setExpanded] = useState<ProductScreen | null>(null);

  useEffect(() => {
    if (!expanded) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setExpanded(null);
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [expanded]);

  return (
    <RevealSection
      id="workspace-ui"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-10 scroll-mt-24"
    >
      <div className="max-w-[1400px] mx-auto space-y-10">
        <div className="max-w-[680px] space-y-3">
          <p className="caption-3 text-primary">Inside the workspace</p>
          <h2 className="heading-3 text-foreground">
            See the hiring workspace in action
          </h2>
          <p className="body-3 text-muted-foreground">
            Every job posting, AI fit score, and interview stage lives in one calm workspace built
            for recruiting teams and hiring managers.
          </p>
        </div>

        <StaggerGroup className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {PRODUCT_SCREENS.map((screen) => {
            const Icon = screen.icon === "kanban" ? KanbanIcon : ShareNetworkIcon;
            return (
              <article
                key={screen.id}
                className="rounded-2xl border border-border bg-card p-6 space-y-5 flex flex-col justify-between motion-weighted transition-[border-color] duration-300 hover:border-primary/40"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <Icon className="w-5 h-5" />
                      </div>
                      <h3 className="title-2 text-foreground">{screen.title}</h3>
                    </div>

                    <button
                      type="button"
                      onClick={() => setExpanded(screen)}
                      aria-label={`Expand ${screen.title} screenshot`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-background px-2.5 py-1.5 caption-4 text-muted-foreground hover:text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[color,background-color,transform] duration-300 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      <MagnifyingGlassIcon className="w-3.5 h-3.5" />
                      <span>Expand</span>
                    </button>
                  </div>

                  <p className="body-6 text-muted-foreground">{screen.description}</p>
                </div>

                <div className="space-y-4">
                  <button
                    type="button"
                    onClick={() => setExpanded(screen)}
                    aria-label={`View full size ${screen.title} screenshot`}
                    className="group block w-full rounded-xl border border-border bg-background overflow-hidden cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Image
                      src={screen.src}
                      alt={screen.alt}
                      width={3420}
                      height={1782}
                      unoptimized
                      className="w-full h-auto block"
                    />
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    {screen.highlights.map((item) => (
                      <span
                        key={item}
                        className="rounded-full bg-secondary px-2.5 py-1 caption-5 text-foreground"
                      >
                        {item}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </StaggerGroup>
      </div>

      {expanded &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={expanded.title}
            onClick={() => setExpanded(null)}
            className="fixed inset-0 z-50 bg-background/85 backdrop-blur-md flex items-center justify-center p-4 sm:p-6"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-6xl rounded-2xl border border-border bg-card p-4 sm:p-6 space-y-4 shadow-xl animate-panel-enter"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <h3 className="title-2 text-foreground">{expanded.title}</h3>
                  <p className="caption-2 text-muted-foreground">{expanded.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setExpanded(null)}
                  aria-label="Close screenshot preview"
                  className="w-9 h-9 rounded-lg border border-border bg-background flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[color,background-color,transform] duration-300 shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <XIcon className="w-4 h-4" />
                </button>
              </div>

              <div className="rounded-xl border border-border bg-background overflow-hidden">
                <Image
                  src={expanded.src}
                  alt={expanded.alt}
                  width={3420}
                  height={1782}
                  unoptimized
                  className="w-full h-auto block"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </RevealSection>
  );
}
