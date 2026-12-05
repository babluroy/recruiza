import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowRightIcon, GithubLogoIcon } from "@/components/PhosphorIcons";
import { HeroEntrance } from "@/components/MotionPrimitives";
import { GITHUB_REPO_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Privacy Policy | Recruiza",
  description:
    "Privacy practices for the Recruiza open-source project website, self-hosted deployments, and enterprise hosting inquiries.",
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10">
        <HeroEntrance>
          <article className="max-w-3xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="caption-3 text-primary">Open Source · Privacy</p>
            <h1 className="heading-3 text-foreground">Privacy Policy</h1>
            <p className="caption-2 text-muted-foreground">Last updated December 2026</p>
          </div>

          <div className="h-px w-full bg-border" />

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">1. Self-hosted deployments and data ownership</h2>
            <p className="body-6 text-muted-foreground">
              Recruiza is an open-source, self-hostable recruitment platform. When an organization
              deploys Recruiza on its own infrastructure, that organization acts as the data
              controller and stores workspace profiles, job postings, candidate applications, PDF
              resumes, AI screening summaries, and interview schedules in its own PostgreSQL,
              Redis, and storage systems. The Recruiza project maintainers do not collect
              telemetry from or have access to data stored in self-hosted instances.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">2. Optional third-party integrations</h2>
            <p className="body-6 text-muted-foreground">
              Self-hosting administrators decide which external integrations to configure in their
              environment—such as OpenAI for LLM resume evaluation (or local static screening with
              no external LLM calls), Supabase Storage for resume files, Google or Microsoft
              Outlook OAuth for authentication and calendar links, and SMTP servers for email
              notifications. Data processed by those integrations is governed by the administrator&apos;s
              configuration and each provider&apos;s own privacy policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">3. Project website, analytics, and browser storage</h2>
            <p className="body-6 text-muted-foreground">
              This project and documentation website uses Google Analytics to measure aggregate
              page traffic and understand how visitors use the site, which may set standard
              analytics cookies in your browser. It also stores your selected color theme
              preference (light, dark, or system) in your browser&apos;s local storage so the
              interface keeps your preference across visits.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">4. Enterprise hosting inquiries</h2>
            <p className="body-6 text-muted-foreground">
              If you submit the optional Enterprise Hosted inquiry form on this website, the
              details you provide (full name, work email, organization name, estimated hiring
              volume, and deployment requirements) are transmitted through Formspree and used solely
              to respond to your managed hosting request.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">5. Candidate requests and inquiries</h2>
            <p className="body-6 text-muted-foreground">
              Candidates applying through a self-hosted Recruiza job link should direct access,
              correction, or deletion requests to the hiring organization operating that instance.
              For questions about this open-source project or inquiries submitted on this website,
              you can reach out via the{" "}
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4 hover:text-primary transition-colors"
              >
                Recruiza GitHub repository
              </a>
              .
            </p>
          </section>

          <div className="pt-4 flex flex-wrap items-center gap-3">
            <Link
              href="/"
              className="group inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 button-sm text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300"
            >
              <span>Back to Recruiza home</span>
              <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-border bg-background px-3 py-2 button-sm text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300"
            >
              <GithubLogoIcon className="w-3.5 h-3.5" />
              <span>GitHub repository</span>
            </a>
          </div>
          </article>
        </HeroEntrance>
      </main>
      <Footer />
    </div>
  );
}
