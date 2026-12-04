"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { RobotIcon, SunIcon, MoonIcon, ArrowRightIcon, GithubLogoIcon } from "./PhosphorIcons";
import { useTheme } from "./ThemeProvider";
import { GITHUB_REPO_URL } from "@/lib/siteConfig";

const NAV_ITEMS = [
  { href: "/#flow", label: "How it works", id: "flow" },
  { href: "/#features", label: "Features", id: "features" },
  { href: "/#architecture", label: "Architecture", id: "architecture" },
  { href: "/#quickstart", label: "Quickstart", id: "quickstart" },
  { href: "/#enterprise", label: "Enterprise", id: "enterprise" },
  { href: "/docs", label: "Docs", id: "docs" },
];

const APP_URL = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");

export function Navbar() {
  const pathname = usePathname();
  const { theme, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [activeId, setActiveId] = useState<string>("");

  const primaryHref = APP_URL ? `${APP_URL}/register` : "/#quickstart";
  const signInHref = APP_URL ? `${APP_URL}/login` : "/#quickstart";

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }

    const sections = NAV_ITEMS.map((item) => document.getElementById(item.id)).filter(
      Boolean
    ) as HTMLElement[];

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveId(entry.target.id);
          }
        }
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    for (const section of sections) {
      observer.observe(section);
    }

    return () => observer.disconnect();
  }, [pathname]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <>
      <header className="fixed top-4 inset-x-0 z-40 px-4">
        <nav
          aria-label="Primary navigation"
          className="max-w-5xl mx-auto p-2 rounded-2xl border border-border bg-card/85 backdrop-blur-md flex items-center justify-between gap-4 motion-weighted transition-[border-color,background-color] duration-300"
        >
          <Link
            href="/"
            className="group flex items-center gap-2 pl-2 pr-3 py-1 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className="w-8 h-8 rounded-lg bg-primary text-primary-foreground flex items-center justify-center shrink-0 motion-weighted transition-transform duration-300 group-hover:scale-105">
              <RobotIcon className="w-4 h-4" />
            </span>
            <span className="title-3 font-semibold text-foreground">Recruiza</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive =
                item.id === "docs"
                  ? pathname.startsWith("/docs")
                  : pathname === "/" && activeId === item.id;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  aria-current={isActive ? "page" : undefined}
                  className={`px-3 py-2 rounded-lg title-4 motion-weighted transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                    isActive
                      ? "bg-secondary text-foreground"
                      : "text-muted-foreground hover:text-foreground hover:bg-muted"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="View Recruiza on GitHub"
              title="GitHub repository"
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted motion-weighted transition-[color,background-color,transform] duration-300 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <GithubLogoIcon className="w-4 h-4" />
            </a>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted motion-weighted transition-[color,background-color,transform] duration-300 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              {theme === "dark" ? (
                <SunIcon className="w-4 h-4" />
              ) : (
                <MoonIcon className="w-4 h-4" />
              )}
            </button>

            {APP_URL && (
              <a
                href={signInHref}
                className="hidden sm:inline-flex items-center rounded-lg px-3 py-2 button-sm text-muted-foreground hover:text-foreground hover:bg-muted motion-weighted transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                Sign in
              </a>
            )}

            <a
              href={primaryHref}
              className="group hidden sm:inline-flex items-center gap-2 rounded-lg bg-primary text-primary-foreground px-3 py-2 button-sm hover:opacity-95 active:scale-[0.98] motion-weighted transition-[opacity,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1"
            >
              <span>Get started</span>
              <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
            </a>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              className="md:hidden w-8 h-8 rounded-lg flex flex-col items-center justify-center gap-1.5 text-foreground hover:bg-muted motion-weighted transition-colors duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer"
            >
              <span
                className={`block w-4 h-0.5 bg-current rounded-full motion-weighted transition-transform duration-300 ${
                  mobileOpen ? "translate-y-1 rotate-45" : ""
                }`}
              />
              <span
                className={`block w-4 h-0.5 bg-current rounded-full motion-weighted transition-transform duration-300 ${
                  mobileOpen ? "-translate-y-1 -rotate-45" : ""
                }`}
              />
            </button>
          </div>
        </nav>
      </header>

      {/* Full height mobile drawer */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-30 md:hidden bg-background/95 backdrop-blur-xl motion-weighted transition-opacity duration-500 ${
          mobileOpen
            ? "opacity-100 pointer-events-auto"
            : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="h-full flex flex-col justify-between px-6 pt-24 pb-8">
          <div className="flex flex-col gap-3">
            {NAV_ITEMS.map((item, idx) => {
              const delayMs = Math.min(idx * 60, 400);
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  style={{ transitionDelay: mobileOpen ? `${delayMs}ms` : "0ms" }}
                  className={`py-3 px-4 rounded-xl border border-border bg-card heading-6 text-foreground motion-weighted transition-[opacity,transform] duration-500 ${
                    mobileOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </div>

          <div
            style={{ transitionDelay: mobileOpen ? "240ms" : "0ms" }}
            className={`space-y-3 motion-weighted transition-[opacity,transform] duration-500 ${
              mobileOpen ? "opacity-100 translate-y-0" : "opacity-0 translate-y-6"
            }`}
          >
            <a
              href={GITHUB_REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card text-foreground px-4 py-3 button-md active:scale-[0.98] motion-weighted transition-transform duration-300"
            >
              <GithubLogoIcon className="w-4 h-4" />
              <span>View on GitHub</span>
            </a>
            {APP_URL && (
              <a
                href={signInHref}
                onClick={() => setMobileOpen(false)}
                className="w-full inline-flex items-center justify-center rounded-xl border border-border bg-card text-foreground px-4 py-3 button-md active:scale-[0.98] motion-weighted transition-transform duration-300"
              >
                Sign in
              </a>
            )}
            <a
              href={primaryHref}
              onClick={() => setMobileOpen(false)}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary text-primary-foreground px-4 py-3 button-md active:scale-[0.98] motion-weighted transition-transform duration-300"
            >
              <span>Get started</span>
              <ArrowRightIcon className="w-4 h-4" />
            </a>
          </div>
        </div>
      </div>
    </>
  );
}
