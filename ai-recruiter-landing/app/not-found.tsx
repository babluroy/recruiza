import React from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { RobotIcon, ArrowRightIcon } from "@/components/PhosphorIcons";
import { HeroEntrance } from "@/components/MotionPrimitives";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />
      <main
        id="main-content"
        className="flex-1 flex items-center justify-center pt-24 pb-16 px-4 sm:px-6 lg:px-10"
      >
        <HeroEntrance className="max-w-md w-full">
          <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 text-center space-y-6">
          <div className="w-12 h-12 rounded-xl border border-primary/20 bg-primary/10 text-primary flex items-center justify-center mx-auto">
            <RobotIcon className="w-6 h-6" />
          </div>

          <div className="space-y-2">
            <p className="font-mono caption-3 text-primary">404</p>
            <h1 className="heading-4 text-foreground">Page not found</h1>
            <p className="body-6 text-muted-foreground">
              The route you requested does not exist on RecruitAI. Return to the main
              platform overview or explore the documentation.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/"
              className="group w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 button-sm hover:opacity-95 active:scale-[0.98] motion-weighted transition-[opacity,transform] duration-300"
            >
              <span>Return home</span>
              <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/docs"
              className="w-full sm:w-auto inline-flex items-center justify-center rounded-lg border border-border bg-background px-3 py-2 button-sm text-foreground hover:bg-muted active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300"
            >
              Read docs
            </Link>
          </div>
          </div>
        </HeroEntrance>
      </main>
      <Footer />
    </div>
  );
}
