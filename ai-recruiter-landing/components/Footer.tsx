import React from "react";
import Link from "next/link";
import { GithubLogoIcon, RobotIcon } from "./PhosphorIcons";
import { GITHUB_REPO_URL } from "@/lib/siteConfig";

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
              <p className="title-4 text-foreground">Recruiza</p>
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
              href="/#architecture"
              className="caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              Architecture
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
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 caption-1 text-muted-foreground hover:text-foreground motion-weighted transition-colors duration-300"
            >
              <GithubLogoIcon className="w-3.5 h-3.5" />
              <span>GitHub</span>
            </a>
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
      </div>
    </footer>
  );
}
