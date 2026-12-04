import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowRightIcon } from "@/components/PhosphorIcons";
import { HeroEntrance } from "@/components/MotionPrimitives";

export const metadata: Metadata = {
  title: "Privacy Policy | RecruitAI",
  description:
    "How RecruitAI handles organization workspaces, candidate applications, resumes, and interview scheduling records.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10">
        <HeroEntrance>
          <article className="max-w-3xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="caption-3 text-primary">Legal</p>
            <h1 className="heading-3 text-foreground">Privacy Policy</h1>
            <p className="caption-2 text-muted-foreground">Last updated December 2026</p>
          </div>

          <div className="h-px w-full bg-border" />

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">1. Workspace and candidate data</h2>
            <p className="body-6 text-muted-foreground">
              RecruitAI stores organization profiles, job postings, candidate applications,
              screening summaries, and interview schedules within isolated tenant workspaces.
              Access to candidate details and uploaded resumes is restricted to authorized
              organization members based on assigned workspace roles.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">2. Authentication and calendar links</h2>
            <p className="body-6 text-muted-foreground">
              Recruiters and interviewers sign in using email credentials or Google sign in.
              Confirmed interviews generate video room links, standard calendar attachments, and
              one click add to calendar links for Google Calendar and Microsoft Outlook.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">3. AI resume evaluation controls</h2>
            <p className="body-6 text-muted-foreground">
              Submitted PDF resumes and job criteria are processed to produce structured fit
              scores, skill matches, and screening summaries that assist human recruiters.
              Organizations retain full control to review, advance, or override every automated
              recommendation.
            </p>
          </section>

          <div className="pt-4">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 button-sm text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300"
            >
              <span>Back to RecruitAI home</span>
              <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
          </div>
          </article>
        </HeroEntrance>
      </main>
      <Footer />
    </div>
  );
}
