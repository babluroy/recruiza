import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowRightIcon } from "@/components/PhosphorIcons";
import { HeroEntrance } from "@/components/MotionPrimitives";

export const metadata: Metadata = {
  title: "Terms of Service | RecruitAI",
  description:
    "Terms governing workspace access, AI screening assistance, and recruitment workflows on RecruitAI.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10">
        <HeroEntrance>
          <article className="max-w-3xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="caption-3 text-primary">Legal</p>
            <h1 className="heading-3 text-foreground">Terms of Service</h1>
            <p className="caption-2 text-muted-foreground">Last updated December 2026</p>
          </div>

          <div className="h-px w-full bg-border" />

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">1. Decision support responsibility</h2>
            <p className="body-6 text-muted-foreground">
              RecruitAI provides structured AI screening summaries, skill match breakdowns, and
              automated interview coordination to assist hiring teams. Final hiring, offer, and
              rejection decisions remain the responsibility of authorized recruiters and hiring
              managers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">2. Workspace governance</h2>
            <p className="body-6 text-muted-foreground">
              Organization owners and administrators control workspace member invitations, role
              permissions, public job posting visibility, application limits, and candidate
              records across their teams.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">3. Acceptable use of public job links</h2>
            <p className="body-6 text-muted-foreground">
              Organizations are responsible for the accuracy of published job descriptions,
              compensation disclosures, and recruitment communications distributed through
              generated public application links.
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
