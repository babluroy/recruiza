import React from "react";
import Link from "next/link";
import { RevealSection } from "./MotionPrimitives";
import { CodeBlock } from "./docs/CodeBlock";
import { ArrowRightIcon, GithubLogoIcon, TerminalWindowIcon } from "./PhosphorIcons";
import { GITHUB_CLONE_URL, GITHUB_REPO_URL } from "@/lib/siteConfig";

const QUICKSTART_COMMANDS = `git clone ${GITHUB_CLONE_URL}
cd recruiza
cp .env.example .env
docker compose up -d --build
docker compose ps`;

const STEPS = [
  { step: "1", label: "Clone repo & copy .env" },
  { step: "2", label: "Start frontend, backend & AI" },
  { step: "3", label: "Open your app URL & sign in" },
];

export function DeploymentQuickstartSection() {
  return (
    <RevealSection
      id="quickstart"
      className="py-12 sm:py-16 px-4 sm:px-6 lg:px-10 scroll-mt-24"
    >
      <div className="max-w-[1400px] mx-auto rounded-2xl border border-border bg-card p-6 sm:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-5 space-y-5">
            <div className="inline-flex items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 caption-4 text-primary">
              <TerminalWindowIcon className="w-3.5 h-3.5" />
              <span>Open Source · Self-Host</span>
            </div>

            <div className="space-y-3">
              <h2 className="heading-3 text-foreground">
                Deploy the full stack in minutes
              </h2>
              <p className="body-6 text-muted-foreground">
                Start the frontend, backend, and AI services locally or on your own server with a
                single setup command.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 caption-4 text-muted-foreground">
              <span className="rounded-md border border-border bg-background px-2.5 py-1">
                Frontend
              </span>
              <span className="rounded-md border border-border bg-background px-2.5 py-1">
                Backend API
              </span>
              <span className="rounded-md border border-border bg-background px-2.5 py-1">
                AI Service
              </span>
              <span className="rounded-md border border-border bg-background px-2.5 py-1">
                Docker Compose
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                href="/docs/quickstart"
                className="group inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-3.5 py-2 button-sm hover:opacity-95 hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[opacity,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span>Read full quickstart</span>
                <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
              </Link>
              <Link
                href="/docs/architecture"
                className="inline-flex items-center justify-center rounded-lg border border-border bg-background px-3.5 py-2 button-sm text-foreground hover:bg-muted hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                View architecture
              </Link>
              <a
                href={GITHUB_REPO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-border bg-background px-3.5 py-2 button-sm text-foreground hover:bg-muted hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <GithubLogoIcon className="w-3.5 h-3.5" />
                <span>View on GitHub</span>
              </a>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <CodeBlock
              code={QUICKSTART_COMMANDS}
              language="bash"
              filename="quickstart"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {STEPS.map((item) => (
                <div
                  key={item.step}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-background px-3 py-2.5"
                >
                  <span className="w-5 h-5 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center text-[11px] font-semibold shrink-0">
                    {item.step}
                  </span>
                  <span className="caption-4 text-muted-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}
