import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { ArrowRightIcon, GithubLogoIcon } from "@/components/PhosphorIcons";
import { HeroEntrance } from "@/components/MotionPrimitives";
import { GITHUB_REPO_URL } from "@/lib/siteConfig";

export const metadata: Metadata = {
  title: "Terms of Use | Recruiza",
  description:
    "Terms governing use of the Recruiza open-source software, project website, self-hosted deployments, and AI screening tools.",
};

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main id="main-content" className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10">
        <HeroEntrance>
          <article className="max-w-3xl mx-auto rounded-2xl border border-border bg-card p-6 sm:p-8 space-y-6">
          <div className="space-y-2">
            <p className="caption-3 text-primary">Open Source · Legal</p>
            <h1 className="heading-3 text-foreground">Terms of Use</h1>
            <p className="caption-2 text-muted-foreground">Last updated December 2026</p>
          </div>

          <div className="h-px w-full bg-border" />

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">1. Open-source software and repository terms</h2>
            <p className="body-6 text-muted-foreground">
              Recruiza is an open-source project published at the{" "}
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="text-foreground underline underline-offset-4 hover:text-primary transition-colors"
              >
                Recruiza GitHub repository
              </a>
              . Copying, modifying, and distributing the source code are governed by the license
              and notices published in that repository. These Terms of Use apply to this project
              website and general use of the software where not superseded by the repository
              license or a separate written agreement.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">2. Self-hosting and operator responsibility</h2>
            <p className="body-6 text-muted-foreground">
              Organizations and individuals that deploy Recruiza on their own infrastructure are
              solely responsible for server security, protecting environment secrets and third-party
              API keys, managing database backups, administering workspace roles and permissions,
              and complying with applicable privacy, data protection, and employment laws.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">3. AI screening as decision support</h2>
            <p className="body-6 text-muted-foreground">
              Recruiza provides structured AI screening summaries, skill match breakdowns, and
              automated interview coordination to assist hiring teams. Automated evaluations are
              advisory only and should not replace human judgment. Final shortlisting, interview,
              offer, and rejection decisions—as well as compliance with anti-discrimination and
              automated hiring regulations—remain the responsibility of the operating organization
              and its authorized reviewers.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">4. Public job links and workspace content</h2>
            <p className="body-6 text-muted-foreground">
              Workspace administrators and recruiters are responsible for the accuracy, legality,
              and disclosures of published job descriptions, compensation details, application
              limits, and candidate communications sent through self-hosted public job links.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">5. Disclaimer of warranties and liability</h2>
            <p className="body-6 text-muted-foreground">
              Recruiza and its documentation are provided &ldquo;as is&rdquo; and &ldquo;as
              available,&rdquo; without warranties of any kind, express or implied, including
              merchantability, fitness for a particular purpose, accuracy, or non-infringement. To
              the fullest extent permitted by law, the project maintainers and contributors are not
              liable for any direct, indirect, incidental, or consequential damages, data loss, or
              hiring outcomes arising from use or deployment of the software.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="heading-6 text-foreground">6. Managed enterprise hosting</h2>
            <p className="body-6 text-muted-foreground">
              Submitting an inquiry through the Enterprise Hosted form on this website does not
              create a service contract. Any managed or dedicated enterprise deployment requested
              through that form is governed by a separate written agreement executed between the
              parties.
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
