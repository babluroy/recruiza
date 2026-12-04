"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CodeBlock } from "@/components/docs/CodeBlock";
import {
  ArrowRightIcon,
  BookOpenIcon,
  CalendarCheckIcon,
  CodeIcon,
  CpuIcon,
  GitBranchIcon,
  GithubLogoIcon,
  KeyIcon,
  MagnifyingGlassIcon,
  RobotIcon,
  SidebarSimpleIcon,
  SlidersIcon,
  TerminalWindowIcon,
  XIcon,
} from "@/components/PhosphorIcons";
import {
  DOC_GROUPS,
  DOC_PAGES,
  DocBlock,
  DocIconName,
  DocPage,
  getAdjacentDocs,
} from "@/lib/docsData";
import { GITHUB_REPO_URL } from "@/lib/siteConfig";

const ICON_MAP: Record<DocIconName, React.ComponentType<{ className?: string }>> = {
  book: BookOpenIcon,
  cpu: CpuIcon,
  terminal: TerminalWindowIcon,
  sliders: SlidersIcon,
  key: KeyIcon,
  robot: RobotIcon,
  calendar: CalendarCheckIcon,
  code: CodeIcon,
  git: GitBranchIcon,
};

interface DocsShellProps {
  doc: DocPage;
}

export function DocsShell({ doc }: DocsShellProps) {
  const [query, setQuery] = useState("");
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [activeHeadingId, setActiveHeadingId] = useState<string>("");

  const headings = useMemo(
    () =>
      doc.blocks.filter(
        (block): block is Extract<DocBlock, { type: "heading" }> => block.type === "heading"
      ),
    [doc.blocks]
  );

  const filteredPages = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return DOC_PAGES;
    return DOC_PAGES.filter((item) => {
      const haystack = [
        item.title,
        item.shortTitle,
        item.summary,
        item.group,
        ...item.keywords,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalized);
    });
  }, [query]);

  const { prev, next } = useMemo(() => getAdjacentDocs(doc.slug), [doc.slug]);

  useEffect(() => {
    if (headings.length === 0) return;

    const elements = headings
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (elements.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHeadingId(entry.target.id);
            break;
          }
        }
      },
      { rootMargin: "-18% 0px -68% 0px" }
    );

    for (const el of elements) {
      observer.observe(el);
    }

    return () => observer.disconnect();
  }, [headings]);

  useEffect(() => {
    document.body.style.overflow = mobileSidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileSidebarOpen]);

  const renderSidebarNav = (onSelect?: () => void) => (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-2 px-1">
        <div className="inline-flex items-center gap-2">
          <span className="w-7 h-7 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center">
            <BookOpenIcon className="w-3.5 h-3.5" />
          </span>
          <div>
            <p className="title-4 text-foreground leading-tight">Documentation</p>
            <p className="caption-5 text-muted-foreground">Open-source guide</p>
          </div>
        </div>
        <span className="rounded-full border border-border bg-muted px-2 py-0.5 caption-4 text-muted-foreground">
          OSS
        </span>
      </div>

      {/* Filter Input */}
      <div className="relative">
        <MagnifyingGlassIcon className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Filter docs..."
          aria-label="Filter documentation sections"
          className="w-full rounded-xl border border-border bg-background pl-9 pr-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      {/* Grouped Links */}
      <nav aria-label="Documentation sidebar" className="space-y-5">
        {DOC_GROUPS.map((group) => {
          const items = filteredPages.filter((page) => page.group === group);
          if (items.length === 0) return null;

          return (
            <div key={group} className="space-y-1.5">
              <p className="px-2.5 caption-3 uppercase tracking-wider text-muted-foreground">
                {group}
              </p>
              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = ICON_MAP[item.icon];
                  const isActive = item.slug === doc.slug;
                  return (
                    <li key={item.slug}>
                      <Link
                        href={`/docs/${item.slug}`}
                        onClick={onSelect}
                        aria-current={isActive ? "page" : undefined}
                        className={`group flex items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-sm motion-weighted transition-colors duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          isActive
                            ? "border-primary/25 bg-primary/10 text-primary font-medium"
                            : "border-transparent text-muted-foreground hover:text-foreground hover:bg-muted/70"
                        }`}
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <Icon
                            className={`w-4 h-4 shrink-0 ${
                              isActive
                                ? "text-primary"
                                : "text-muted-foreground group-hover:text-foreground"
                            }`}
                          />
                          <span className="truncate">{item.shortTitle}</span>
                        </span>
                        {item.badge && (
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${
                              isActive
                                ? "bg-primary/15 text-primary"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {item.badge}
                          </span>
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {filteredPages.length === 0 && (
          <div className="rounded-xl border border-border bg-muted/40 p-4 text-center space-y-2">
            <p className="caption-1 text-foreground">No matching docs</p>
            <p className="caption-5 text-muted-foreground">
              Try searching for docker, env, api, or langgraph.
            </p>
            <button
              type="button"
              onClick={() => setQuery("")}
              className="caption-3 text-primary hover:underline cursor-pointer"
            >
              Reset filter
            </button>
          </div>
        )}
      </nav>
    </div>
  );

  const ActiveIcon = ICON_MAP[doc.icon];

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      <Navbar />

      <main id="main-content" className="flex-1 pt-24 pb-16 px-4 sm:px-6 lg:px-10">
        <div className="max-w-[1400px] mx-auto">
          {/* Mobile Docs Sidebar Trigger */}
          <div className="lg:hidden mb-6 flex items-center justify-between gap-3 rounded-2xl border border-border bg-card p-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-lg bg-primary/10 text-primary border border-primary/20 flex items-center justify-center shrink-0">
                <ActiveIcon className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="caption-5 text-muted-foreground truncate">{doc.group}</p>
                <p className="title-4 text-foreground truncate">{doc.shortTitle}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-border bg-background px-3 py-2 button-sm text-foreground hover:bg-muted shrink-0 cursor-pointer"
            >
              <SidebarSimpleIcon className="w-4 h-4" />
              <span>Menu</span>
            </button>
          </div>

          {/* Mobile Drawer */}
          {mobileSidebarOpen && (
            <div className="fixed inset-0 z-50 lg:hidden flex">
              <div
                className="fixed inset-0 bg-background/80 backdrop-blur-sm"
                onClick={() => setMobileSidebarOpen(false)}
                aria-hidden="true"
              />
              <aside className="relative z-10 w-80 max-w-[85vw] h-full overflow-y-auto border-r border-border bg-card p-5 space-y-4">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <span className="title-3 text-foreground">Recruiza Docs</span>
                  <button
                    type="button"
                    onClick={() => setMobileSidebarOpen(false)}
                    aria-label="Close documentation menu"
                    className="w-8 h-8 rounded-lg flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted cursor-pointer"
                  >
                    <XIcon className="w-4 h-4" />
                  </button>
                </div>
                {renderSidebarNav(() => setMobileSidebarOpen(false))}
              </aside>
            </div>
          )}

          {/* Desktop 3-column layout */}
          <div className="lg:grid lg:grid-cols-[264px_minmax(0,1fr)] xl:grid-cols-[272px_minmax(0,1fr)_210px] gap-8 lg:gap-10 items-start">
            {/* Left Sidebar */}
            <aside className="hidden lg:block sticky top-24 rounded-2xl border border-border bg-card p-4 max-h-[calc(100vh-7.5rem)] overflow-y-auto">
              {renderSidebarNav()}
            </aside>

            {/* Main Documentation Content */}
            <article className="min-w-0 rounded-2xl border border-border bg-card p-6 sm:p-8 lg:p-10 space-y-8 animate-panel-enter">
              {/* Header */}
              <header className="space-y-4">
                <div className="flex flex-wrap items-center gap-2 caption-4 text-muted-foreground">
                  <Link href="/docs" className="hover:text-foreground transition-colors">
                    Docs
                  </Link>
                  <span aria-hidden="true">/</span>
                  <span>{doc.group}</span>
                  <span aria-hidden="true">/</span>
                  <span className="text-foreground font-medium">{doc.shortTitle}</span>
                </div>

                <div className="space-y-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <h1 className="heading-3 text-foreground">{doc.title}</h1>
                    {doc.badge && (
                      <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-2.5 py-0.5 caption-3 text-primary">
                        {doc.badge}
                      </span>
                    )}
                  </div>
                  <p className="body-3 text-muted-foreground max-w-3xl">{doc.summary}</p>
                </div>
              </header>

              <div className="h-px w-full bg-border" />

              {/* Body Blocks */}
              <div className="space-y-6">
                {doc.blocks.map((block, index) => (
                  <DocBlockRenderer key={`${doc.slug}-block-${index}`} block={block} />
                ))}
              </div>

              {/* Prev / Next Navigation */}
              <div className="pt-6 border-t border-border grid grid-cols-1 sm:grid-cols-2 gap-4">
                {prev ? (
                  <Link
                    href={`/docs/${prev.slug}`}
                    className="group rounded-xl border border-border bg-background p-4 hover:border-primary/40 hover:bg-muted/40 motion-weighted transition-colors duration-200 flex flex-col gap-1"
                  >
                    <span className="caption-4 text-muted-foreground">Previous</span>
                    <span className="title-3 text-foreground group-hover:text-primary transition-colors">
                      {prev.shortTitle}
                    </span>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {next && (
                  <Link
                    href={`/docs/${next.slug}`}
                    className="group rounded-xl border border-border bg-background p-4 hover:border-primary/40 hover:bg-muted/40 motion-weighted transition-colors duration-200 flex flex-col items-end text-right gap-1"
                  >
                    <span className="caption-4 text-muted-foreground">Next</span>
                    <span className="inline-flex items-center gap-1.5 title-3 text-foreground group-hover:text-primary transition-colors">
                      <span>{next.shortTitle}</span>
                      <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-200 group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                )}
              </div>
            </article>

            {/* Right Table of Contents */}
            <aside className="hidden xl:block sticky top-24 space-y-3">
              {headings.length > 0 && (
                <div className="rounded-2xl border border-border bg-card p-4 space-y-3">
                  <p className="caption-3 uppercase tracking-wider text-muted-foreground">
                    On this page
                  </p>
                  <nav aria-label="On this page">
                    <ul className="space-y-1.5 border-l border-border pl-3">
                      {headings.map((h) => {
                        const isActive = activeHeadingId === h.id;
                        return (
                          <li key={h.id}>
                            <a
                              href={`#${h.id}`}
                              className={`block text-xs leading-snug py-0.5 transition-colors ${
                                isActive
                                  ? "text-primary font-medium"
                                  : "text-muted-foreground hover:text-foreground"
                              }`}
                            >
                              {h.title}
                            </a>
                          </li>
                        );
                      })}
                    </ul>
                  </nav>
                </div>
              )}

              <div className="rounded-2xl border border-border bg-card p-4 space-y-2">
                <p className="caption-3 text-foreground">Open Source Stack</p>
                <p className="caption-5 text-muted-foreground">
                  Self-host with Docker Compose or run Backend, AI, and Frontend locally.
                </p>
                <div className="flex flex-col gap-1.5 pt-1">
                  <a
                    href={GITHUB_REPO_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 caption-3 text-primary hover:underline"
                  >
                    <GithubLogoIcon className="w-3.5 h-3.5" />
                    <span>GitHub repository</span>
                  </a>
                  <Link
                    href="/docs/contributing"
                    className="inline-flex items-center gap-1.5 caption-3 text-primary hover:underline"
                  >
                    <span>Contribution guide</span>
                    <ArrowRightIcon className="w-3 h-3" />
                  </Link>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

function DocBlockRenderer({ block }: { block: DocBlock }) {
  switch (block.type) {
    case "paragraph":
      return <p className="body-6 text-muted-foreground leading-relaxed">{block.text}</p>;

    case "heading":
      return (
        <h2
          id={block.id}
          className="heading-6 text-foreground pt-2 scroll-mt-28 flex items-center gap-2 group"
        >
          <span>{block.title}</span>
          <a
            href={`#${block.id}`}
            aria-label={`Link to ${block.title}`}
            className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-primary transition-opacity text-sm font-mono"
          >
            #
          </a>
        </h2>
      );

    case "code":
      return (
        <CodeBlock
          code={block.code}
          language={block.language}
          filename={block.filename}
        />
      );

    case "callout": {
      const toneStyles =
        block.tone === "warning"
          ? "border-amber-500/30 bg-amber-500/5"
          : block.tone === "tip"
            ? "border-primary/30 bg-primary/5"
            : "border-border bg-muted/40";
      const badgeStyles =
        block.tone === "warning"
          ? "text-amber-700 dark:text-amber-300"
          : block.tone === "tip"
            ? "text-primary"
            : "text-foreground";

      return (
        <div className={`rounded-xl border p-4 space-y-1.5 ${toneStyles}`}>
          <p className={`title-4 ${badgeStyles}`}>{block.title}</p>
          <p className="body-6 text-muted-foreground leading-relaxed">{block.text}</p>
        </div>
      );
    }

    case "list": {
      if (block.ordered) {
        return (
          <ol className="space-y-3">
            {block.items.map((item, idx) => (
              <li
                key={idx}
                className="flex items-start gap-3 rounded-xl border border-border bg-background/60 p-4"
              >
                <span className="w-6 h-6 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center justify-center caption-3 shrink-0 mt-0.5">
                  {idx + 1}
                </span>
                <div className="space-y-0.5 min-w-0">
                  {item.title && <p className="title-4 text-foreground">{item.title}</p>}
                  <p className="body-6 text-muted-foreground">{item.text}</p>
                </div>
              </li>
            ))}
          </ol>
        );
      }

      return (
        <ul className="space-y-2.5">
          {block.items.map((item, idx) => (
            <li key={idx} className="flex items-start gap-2.5 body-6 text-muted-foreground">
              <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0 mt-2" />
              <span>
                {item.title && (
                  <strong className="font-semibold text-foreground">{item.title}: </strong>
                )}
                {item.text}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    case "table":
      return (
        <div className="rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  {block.headers.map((header) => (
                    <th
                      key={header}
                      className="px-4 py-3 caption-3 text-foreground whitespace-nowrap"
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {block.rows.map((row, rowIdx) => (
                  <tr key={rowIdx} className="hover:bg-muted/30 transition-colors">
                    {row.map((cell, cellIdx) => (
                      <td
                        key={cellIdx}
                        className={`px-4 py-3 text-sm align-top ${
                          cellIdx === 0
                            ? "font-mono text-xs sm:text-[13px] font-medium text-foreground whitespace-nowrap"
                            : "text-muted-foreground"
                        }`}
                      >
                        {cell}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      );

    case "cards":
      return (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {block.items.map((card) => {
            const content = (
              <div className="h-full rounded-xl border border-border bg-background p-5 space-y-2.5 hover:border-primary/40 motion-weighted transition-colors duration-200">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="title-3 text-foreground">{card.title}</h3>
                  {card.badge && (
                    <span className="rounded-full bg-muted px-2 py-0.5 caption-5 text-muted-foreground shrink-0">
                      {card.badge}
                    </span>
                  )}
                </div>
                <p className="body-6 text-muted-foreground">{card.description}</p>
              </div>
            );

            return card.href ? (
              <Link key={card.title} href={card.href} className="block">
                {content}
              </Link>
            ) : (
              <div key={card.title}>{content}</div>
            );
          })}
        </div>
      );
  }
}
