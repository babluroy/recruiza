import React from "react";
import { RevealSection, StaggerGroup } from "./MotionPrimitives";
import {
  RobotIcon,
  CalendarCheckIcon,
  KanbanIcon,
  ShareNetworkIcon,
  ListChecksIcon,
  BuildingsIcon,
} from "./PhosphorIcons";

const FEATURES = [
  {
    icon: ShareNetworkIcon,
    title: "Instant job links",
    description:
      "Publish a role to generate a public apply link and ready to post captions. Candidates submit without creating an account.",
  },
  {
    icon: RobotIcon,
    title: "Transparent AI screening",
    description:
      "Evaluates incoming PDF resumes against your criteria with clear fit scores, matched skills, gaps, and full human overrides.",
  },
  {
    icon: CalendarCheckIcon,
    title: "Availability matched booking",
    description:
      "Applicants choose preferred windows while applying, and qualified candidates book directly into open interviewer slots.",
  },
  {
    icon: KanbanIcon,
    title: "Unified ATS pipeline",
    description:
      "Track every candidate across stages in Board or List views with AI summaries, round status, and pending offer alerts.",
  },
  {
    icon: ListChecksIcon,
    title: "Focused interviewer portal",
    description:
      "Panelists see only their assigned interviews, video meeting links, calendar invites, and structured scorecards.",
  },
  {
    icon: BuildingsIcon,
    title: "Multi workspace teams",
    description:
      "Manage separate company workspaces under one login with Owner, Admin, and Interviewer role permissions.",
  },
];

export function FeaturesSection() {
  return (
    <RevealSection
      id="features"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-10 scroll-mt-24"
    >
      <div className="max-w-[1400px] mx-auto space-y-10">
        <div className="max-w-[680px] space-y-3">
          <p className="caption-3 text-primary">Core capabilities</p>
          <h2 className="heading-3 text-foreground">
            Everything your team needs to screen and schedule
          </h2>
          <p className="body-3 text-muted-foreground">
            Built to remove manual busywork while keeping recruiters and hiring managers in full
            control.
          </p>
        </div>

        <StaggerGroup className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {FEATURES.map((feature) => {
            const Icon = feature.icon;
            return (
              <article
                key={feature.title}
                className="group rounded-2xl border border-border bg-card p-6 space-y-4 motion-weighted transition-[transform,border-color] duration-300 hover:-translate-y-0.5 hover:border-primary/40"
              >
                <div className="w-10 h-10 rounded-xl border border-primary/20 bg-primary/10 text-primary flex items-center justify-center motion-weighted transition-transform duration-300 group-hover:scale-105">
                  <Icon className="w-5 h-5" />
                </div>
                <div className="space-y-2">
                  <h3 className="title-2 text-foreground">{feature.title}</h3>
                  <p className="body-6 text-muted-foreground">{feature.description}</p>
                </div>
              </article>
            );
          })}
        </StaggerGroup>
      </div>
    </RevealSection>
  );
}
