import React from "react";
import { Navbar } from "@/components/Navbar";
import { HeroWorkspacePreview } from "@/components/HeroWorkspacePreview";
import { FeaturesSection } from "@/components/FeaturesSection";
import { ProductPreviewSection } from "@/components/ProductPreviewSection";
import { ArchitectureSection } from "@/components/ArchitectureSection";
import { DeploymentQuickstartSection } from "@/components/DeploymentQuickstartSection";
import { EnterpriseHostedSection } from "@/components/EnterpriseHostedSection";
import { Footer } from "@/components/Footer";
import { HeroEntrance, TaglineReveal } from "@/components/MotionPrimitives";
import { ArrowRightIcon, GithubLogoIcon } from "@/components/PhosphorIcons";
import { GITHUB_REPO_URL } from "@/lib/siteConfig";

const APP_URL = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");

export default function Home() {
  const primaryHref = APP_URL ? `${APP_URL}/register` : "#quickstart";

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main id="main-content" className="flex-1 pt-20 sm:pt-22">
        {/* Hero Section */}
        <section className="pt-4 pb-12 sm:pt-6 sm:pb-16 px-4 sm:px-6 lg:px-10">
          <div className="max-w-[1400px] mx-auto space-y-10 sm:space-y-12">
            <div className="flex flex-col items-center text-center space-y-6">
              <HeroEntrance delayMs={0}>
                <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-3 py-1 caption-4 text-foreground">
                  <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse" />
                  <span>All in one platform · Job creation to interview scheduling</span>
                </div>
              </HeroEntrance>

              <HeroEntrance delayMs={60}>
                <h1 className="heading-1 hero-heading-gradient max-w-[680px]">
                  AI screens candidates
                  <br />
                  the moment they apply.
                </h1>
              </HeroEntrance>

              <HeroEntrance delayMs={120}>
                <p className="body-3 text-muted-foreground max-w-[680px]">
                  One platform from job creation to AI screening and interview scheduling. Publish
                  a role link, auto score incoming resumes on apply, and book qualified candidates.
                </p>
              </HeroEntrance>

              <HeroEntrance delayMs={180}>
                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <a
                    href={primaryHref}
                    className="group inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 button-md hover:opacity-95 hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[opacity,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                  >
                    <span>Quickstart</span>
                    <ArrowRightIcon className="w-4 h-4 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
                  </a>

                  <a
                    href="#features"
                    className="inline-flex items-center justify-center rounded-lg border border-border bg-card text-foreground px-3 py-2 button-md hover:bg-muted hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                  >
                    Explore features
                  </a>

                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-card text-foreground px-3 py-2 button-md hover:bg-muted hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
                  >
                    <GithubLogoIcon className="w-4 h-4" />
                    <span>GitHub</span>
                  </a>
                </div>
              </HeroEntrance>
            </div>

            <HeroEntrance delayMs={240}>
              <div id="flow" className="scroll-mt-24">
                <HeroWorkspacePreview />
              </div>
            </HeroEntrance>
          </div>
        </section>

        {/* Core Features */}
        <FeaturesSection />

        {/* Product UI Screenshots */}
        <ProductPreviewSection />

        {/* Tagline Reveal */}
        <section aria-label="Core promise" className="py-16 sm:py-20 px-4 sm:px-6 lg:px-10">
          <div className="max-w-[1400px] mx-auto">
            <TaglineReveal text="Stop sorting resumes by hand and chasing calendars. Let structured AI evaluation surface strong candidates while your team focuses on hiring." />
          </div>
        </section>

        {/* System Architecture Diagram */}
        <ArchitectureSection />

        {/* Deployment Quickstart */}
        <DeploymentQuickstartSection />

        {/* Enterprise Hosted Plan */}
        <EnterpriseHostedSection />
      </main>

      <Footer />
    </div>
  );
}
