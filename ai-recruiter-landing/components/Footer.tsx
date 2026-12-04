import React from "react";
import Link from "next/link";
import { RobotIcon } from "./PhosphorIcons";

export function Footer() {
  return (
    <footer className="py-12 px-4 sm:px-6 lg:px-10">
      <div className="max-w-[1400px] mx-auto space-y-8">
        <div className="h-px w-full bg-border" />

        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <span className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0">
              <RobotIcon className="w-4 h-4" />
            </span>
            <div>
              <p className="title-4 text-foreground">RecruitAI</p>
              <p className="caption-5 text-muted-foreground">
                Automated resume screening, shareable job links, and interview scheduling
              </p>
            </div>
          </div>

          <nav aria-label="Footer navigation" className="flex flex-wrap items-center gap-6">
            <Link
              href="/#flow"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              How it works
            </Link>
            <Link
              href="/#features"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Features
            </Link>
            <Link
              href="/#quickstart"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Quickstart
            </Link>
            <Link
              href="/#enterprise"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Enterprise
            </Link>
            <Link
              href="/docs"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Docs
            </Link>
            <Link
              href="/privacy"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Terms of Service
            </Link>
          </nav>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 caption-5 text-muted-foreground">
          <p>RecruitAI Talent Platform. All rights reserved.</p>
          <p>Structured recruitment workflows with human in the loop decision control.</p>
        </div>
      </div>
    </footer>
  );
}
