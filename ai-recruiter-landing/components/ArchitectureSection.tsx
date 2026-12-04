"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { RevealSection, usePrefersReducedMotion } from "./MotionPrimitives";
import {
  ArrowDownIcon,
  ArrowRightIcon,
  CalendarCheckIcon,
  CloudIcon,
  CodeIcon,
  CpuIcon,
  DatabaseIcon,
  GlobeIcon,
  LockKeyIcon,
  PauseIcon,
  PlayIcon,
  RobotIcon,
  StackIcon,
} from "./PhosphorIcons";

type FlowMode = "all" | "apply" | "screen" | "schedule";

type NodeId =
  | "client"
  | "frontend"
  | "backend"
  | "postgres"
  | "redis"
  | "ai"
  | "supabase"
  | "oauth"
  | "openai";

interface FlowMeta {
  id: FlowMode;
  label: string;
  summary: string;
  activeNodes: NodeId[];
  activeEdges: string[];
}

const FLOW_MODES: FlowMeta[] = [
  {
    id: "all",
    label: "Full stack",
    summary: "All 5 Docker Compose services on ai_hr_network plus optional cloud integrations",
    activeNodes: [
      "client",
      "frontend",
      "backend",
      "postgres",
      "redis",
      "ai",
      "supabase",
      "oauth",
      "openai",
    ],
    activeEdges: [
      "client-frontend",
      "frontend-backend",
      "backend-postgres",
      "backend-redis",
      "redis-ai",
      "ai-backend",
      "ext-supabase",
      "ext-oauth",
      "ext-openai",
    ],
  },
  {
    id: "apply",
    label: "1. Apply & enqueue",
    summary: "Public candidate submits PDF resume -> Express validates, stores, and queues screening",
    activeNodes: ["client", "frontend", "backend", "postgres", "redis", "supabase"],
    activeEdges: [
      "client-frontend",
      "frontend-backend",
      "backend-postgres",
      "backend-redis",
      "ext-supabase",
    ],
  },
  {
    id: "screen",
    label: "2. AI screening",
    summary: "BullMQ worker runs 3-stage LangGraph pipeline and posts signed scores back to Backend",
    activeNodes: ["redis", "ai", "backend", "postgres", "openai"],
    activeEdges: ["redis-ai", "ai-backend", "backend-postgres", "ext-openai"],
  },
  {
    id: "schedule",
    label: "3. Schedule & sync",
    summary: "Qualified candidates match interviewer availability and trigger calendar & email invites",
    activeNodes: ["client", "frontend", "backend", "postgres", "oauth"],
    activeEdges: ["client-frontend", "frontend-backend", "backend-postgres", "ext-oauth"],
  },
];

interface NodeDetails {
  id: NodeId;
  title: string;
  container: string;
  port: string;
  directory: string;
  stack: string;
  description: string;
  highlights: string[];
}

const NODE_DETAILS: Record<NodeId, NodeDetails> = {
  client: {
    id: "client",
    title: "Browser / Client",
    container: "External Ingress",
    port: "HTTP :3000",
    directory: "Public & Workspace UI",
    stack: "Recruiters · Panelists · Applicants",
    description:
      "Recruiters and hiring managers access the ATS workspace, panelists review scorecards, and candidates submit resumes via unauthenticated job links.",
    highlights: ["Public apply links", "ATS Kanban & list", "Interviewer portal"],
  },
  frontend: {
    id: "frontend",
    title: "Frontend SPA & Nginx",
    container: "ai_hr_frontend",
    port: ":3000",
    directory: "Frontend/",
    stack: "React 18 · Vite · TypeScript · TailwindCSS · Nginx",
    description:
      "Serves the single-page application on port 3000 and reverse-proxies all /api/* requests internally to backend:5001 on the Docker bridge network.",
    highlights: ["Nginx /api/ proxy", "Multi-org switcher", "Theme & RBAC UI"],
  },
  backend: {
    id: "backend",
    title: "Backend API",
    container: "ai_hr_backend",
    port: ":5001",
    directory: "Backend/",
    stack: "Node.js 22 · Express · TypeScript · Drizzle ORM · BullMQ",
    description:
      "Core REST API handling JWT & OAuth auth, X-Org-Id multi-tenant isolation, job posts, application ingestion, interview scheduling, and Bull Board monitoring (/admin/queues).",
    highlights: ["Zod validation", "BullMQ producer", "RFC 5545 .ics export"],
  },
  postgres: {
    id: "postgres",
    title: "PostgreSQL 16",
    container: "ai_hr_postgres",
    port: ":5432",
    directory: "Backend/drizzle/",
    stack: "postgres:16-alpine · Drizzle Schema",
    description:
      "Primary relational store persisting users, workspaces, memberships, job posts, candidate applications, AI screening outputs, and booked interview slots.",
    highlights: ["users & orgs", "job_posts", "job_applications & interviews"],
  },
  redis: {
    id: "redis",
    title: "Redis 7 · BullMQ",
    container: "ai_hr_redis",
    port: ":6379",
    directory: "Backend/src/queues/",
    stack: "redis:7-alpine · BullMQ Broker",
    description:
      "Decouples slow PDF parsing and LLM evaluation from candidate HTTP submissions via durable screening-processing and process-screening queues.",
    highlights: ["screening-processing", "process-screening", "Retry & backoff"],
  },
  ai: {
    id: "ai",
    title: "AI Screening Service",
    container: "ai_hr_ai_service",
    port: ":8000",
    directory: "Ai/",
    stack: "Python 3.12 · FastAPI · LangGraph · pypdf",
    description:
      "Consumes BullMQ jobs with configurable concurrency, runs the 3-stage LangGraph evaluation workflow, and sends signed results back via x-internal-api-key.",
    highlights: [
      "extractRequirements",
      "parseResume (pypdf)",
      "evaluateCandidate -> webhook",
    ],
  },
  supabase: {
    id: "supabase",
    title: "Supabase Storage",
    container: "Optional Cloud Storage",
    port: "HTTPS",
    directory: "SUPABASE_URL",
    stack: "Object Storage · Signed PDF URLs",
    description:
      "Optional cloud bucket storage for uploaded candidate resume PDFs; falls back gracefully when local buffer screening is used.",
    highlights: ["Resume PDF storage", "Signed URL fetch"],
  },
  oauth: {
    id: "oauth",
    title: "Google / Outlook / SMTP",
    container: "Optional Auth, Calendar & Email",
    port: "HTTPS / SMTP",
    directory: "GOOGLE_* / OUTLOOK_* / SMTP_*",
    stack: "OAuth 2.0 · Calendar APIs · Nodemailer / Resend",
    description:
      "Optional integrations for Google and Microsoft sign-in, direct calendar event sync with Meet/Teams links, and transactional interview emails.",
    highlights: ["Google & Outlook OAuth", "Calendar event sync", "SMTP / Resend invites"],
  },
  openai: {
    id: "openai",
    title: "OpenAI API",
    container: "Optional LLM Provider",
    port: "HTTPS",
    directory: "USE_STATIC_SCREENING",
    stack: "OpenAI Models · Mock Mode Fallback",
    description:
      "Powers live semantic candidate scoring when USE_STATIC_SCREENING=False; set to True for zero-token local testing of the entire queue pipeline.",
    highlights: ["Live LLM scoring", "Static mock mode"],
  },
};

const LANGGRAPH_STAGES = [
  "1. extractRequirements",
  "2. parseResume",
  "3. evaluateCandidate",
];

export function ArchitectureSection() {
  const prefersReduced = usePrefersReducedMotion();
  const [flowMode, setFlowMode] = useState<FlowMode>("all");
  const [selectedNode, setSelectedNode] = useState<NodeId>("backend");
  const [isPlaying, setIsPlaying] = useState(true);
  const [isInView, setIsInView] = useState(true);
  const [isTabVisible, setIsTabVisible] = useState(true);
  const canvasRef = useRef<HTMLDivElement>(null);

  const userPlaying = isPlaying && !prefersReduced;
  const effectivePlaying = userPlaying && isInView && isTabVisible;

  useEffect(() => {
    const el = canvasRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsInView(entry.isIntersecting);
        }
      },
      { threshold: 0.08 }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsTabVisible(document.visibilityState === "visible");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
  }, []);

  const activeFlow = FLOW_MODES.find((item) => item.id === flowMode) ?? FLOW_MODES[0];
  const inspected = NODE_DETAILS[selectedNode];

  const isNodeActive = (id: NodeId) => activeFlow.activeNodes.includes(id);
  const isEdgeActive = (edge: string) => activeFlow.activeEdges.includes(edge);

  const handleSelectFlow = (mode: FlowMode) => {
    setFlowMode(mode);
    if (mode === "apply") setSelectedNode("frontend");
    else if (mode === "screen") setSelectedNode("ai");
    else if (mode === "schedule") setSelectedNode("oauth");
    else setSelectedNode("backend");
  };

  const nodeCardClass = (id: NodeId, dashed = false) => {
    const active = isNodeActive(id);
    const selected = selectedNode === id;

    return `group w-full text-left rounded-xl border ${
      dashed ? "border-dashed" : ""
    } p-4 motion-weighted transition-[border-color,background-color,opacity,transform] duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
      selected
        ? "border-primary bg-primary/[0.06] ring-1 ring-primary/30"
        : active
        ? "border-border bg-card hover:border-primary/50 hover:-translate-y-0.5"
        : "border-border/60 bg-card/60 opacity-45 hover:opacity-80"
    }`;
  };

  const edgeTextClass = (edge: string) => {
    const active = isEdgeActive(edge);
    if (flowMode !== "all" && active) {
      return "border-primary/40 bg-primary/10 text-primary";
    }
    if (active) {
      return "border-border bg-card text-foreground/85";
    }
    return "border-border/60 bg-card/70 text-muted-foreground/50";
  };

  const edgeArrowColor = (edge: string) => {
    const active = isEdgeActive(edge);
    if (flowMode !== "all" && active) return "text-primary";
    if (active) return "text-primary/80";
    return "text-border";
  };

  const shouldAnimateEdge = (edge: string) =>
    isEdgeActive(edge) && !prefersReduced;

  const isHighlightedEdge = (edge: string) =>
    flowMode !== "all" && isEdgeActive(edge);

  return (
    <RevealSection
      id="architecture"
      className="py-16 sm:py-20 px-4 sm:px-6 lg:px-10 scroll-mt-24"
    >
      <div className="max-w-[1400px] mx-auto space-y-10">
        {/* Section Heading */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-[680px] space-y-3">
            <p className="caption-3 text-primary">System architecture</p>
            <h2 className="heading-3 text-foreground">
              Five coordinated services, built to self-host
            </h2>
            <p className="body-3 text-muted-foreground">
              Nginx proxies API traffic to Express, PostgreSQL stores workspace state, and Redis
              decouples LangGraph resume screening across a shared Docker bridge network.
            </p>
          </div>

          <Link
            href="/docs/architecture"
            className="group self-start lg:self-auto inline-flex items-center gap-2 rounded-lg border border-border bg-card px-3.5 py-2 button-sm text-foreground hover:bg-muted hover:-translate-y-0.5 active:scale-[0.98] motion-weighted transition-[background-color,transform] duration-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span>Architecture docs</span>
            <ArrowRightIcon className="w-3.5 h-3.5 motion-weighted transition-transform duration-300 group-hover:translate-x-0.5" />
          </Link>
        </div>

        {/* Interactive Diagram Card */}
        <div className="rounded-2xl border border-border bg-card p-5 sm:p-8 space-y-6">
          {/* Header & Flow Filter Bar */}
          <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-emerald-600 dark:bg-emerald-400 animate-pulse shrink-0" />
                <p className="caption-3 text-foreground">Topology &amp; data flow</p>
                <span className="font-mono caption-5 rounded-md border border-border bg-secondary px-2 py-0.5 text-muted-foreground">
                  ai_hr_network
                </span>
              </div>
              <p className="caption-4 text-muted-foreground">{activeFlow.summary}</p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                role="tablist"
                aria-label="Filter architecture data flow"
                className="flex flex-wrap items-center gap-1.5"
              >
                {FLOW_MODES.map((mode) => {
                  const isSelected = flowMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => handleSelectFlow(mode.id)}
                      className={`rounded-lg border px-3 py-1.5 caption-4 motion-weighted transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        isSelected
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-border bg-background text-muted-foreground hover:text-foreground hover:bg-muted"
                      }`}
                    >
                      {mode.label}
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                onClick={() => setIsPlaying((prev) => !prev)}
                aria-label={userPlaying ? "Pause data flow animation" : "Play data flow animation"}
                className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 py-1.5 caption-4 text-foreground hover:bg-muted motion-weighted transition-colors duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                {userPlaying ? (
                  <>
                    <PauseIcon className="w-3 h-3" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <PlayIcon className="w-3 h-3" />
                    <span>Play</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Blueprint Diagram Canvas */}
          <div
            ref={canvasRef}
            className="rounded-xl border border-border bg-background bg-[radial-gradient(var(--border)_1px,transparent_1px)] [background-size:20px_20px] p-4 sm:p-6 space-y-4"
          >
            {/* Desktop Architecture Topology (lg+) */}
            <div className="hidden lg:block space-y-0">
              {/* Tier 0: External Client Ingress */}
              <div className="grid grid-cols-12 items-center">
                <div className="col-span-3">
                  <button
                    type="button"
                    onClick={() => setSelectedNode("client")}
                    aria-pressed={selectedNode === "client"}
                    className={nodeCardClass("client")}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <GlobeIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="title-4 text-foreground truncate">Browser / Client</p>
                          <p className="caption-5 text-muted-foreground truncate">
                            Recruiters · Candidates
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-primary shrink-0">:3000</span>
                    </div>
                  </button>
                </div>

                <div className="col-span-9 pl-6 flex items-center justify-end gap-2">
                  <span className="rounded-full border border-border bg-card px-3 py-1 caption-5 text-muted-foreground">
                    Click any service box to inspect ports, containers &amp; stack
                  </span>
                </div>
              </div>

              {/* Ingress Connector (Client -> Frontend) */}
              <div className="grid grid-cols-12 h-11">
                <div className="col-span-3 relative flex items-center justify-center">
                  <VerticalFlowTrack
                    active={isEdgeActive("client-frontend")}
                    highlighted={isHighlightedEdge("client-frontend")}
                    animated={shouldAnimateEdge("client-frontend")}
                    playing={effectivePlaying}
                    direction="down"
                    delayMs={0}
                  />
                  <span
                    className={`relative z-10 rounded-full border px-2.5 py-0.5 font-mono text-[11px] ${edgeTextClass(
                      "client-frontend"
                    )}`}
                  >
                    HTTP :3000
                  </span>
                  <ArrowDownIcon
                    className={`absolute -bottom-1 left-1/2 -translate-x-1/2 w-3.5 h-3.5 ${edgeArrowColor(
                      "client-frontend"
                    )}`}
                  />
                </div>
              </div>

              {/* Docker Bridge Network Perimeter */}
              <div className="rounded-2xl border border-dashed border-primary/35 bg-card/55 p-5 pt-7 relative">
                <span className="absolute -top-3 left-5 inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card px-3 py-0.5 font-mono text-[11px] font-medium text-primary">
                  <span className="w-1.5 h-1.5 rounded-full bg-primary" />
                  docker network: ai_hr_network
                </span>

                {/* Row 1: Frontend -> Backend API */}
                <div className="grid grid-cols-12 items-stretch">
                  {/* Frontend Node (cols 1-3) */}
                  <div className="col-span-3 flex">
                    <button
                      type="button"
                      onClick={() => setSelectedNode("frontend")}
                      aria-pressed={selectedNode === "frontend"}
                      className={nodeCardClass("frontend")}
                    >
                      <div className="space-y-3">
                        <div className="flex items-start justify-between gap-2">
                          <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <CodeIcon className="w-4 h-4" />
                          </span>
                          <span className="font-mono text-[11px] rounded-md bg-secondary px-2 py-0.5 text-foreground">
                            :3000
                          </span>
                        </div>
                        <div className="space-y-1">
                          <p className="title-4 text-foreground">Frontend SPA</p>
                          <p className="caption-5 text-muted-foreground">
                            React 18 · Vite · Tailwind · Nginx
                          </p>
                        </div>
                        <div className="pt-1 border-t border-border/70 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground truncate">
                            ai_hr_frontend
                          </span>
                          <span className="font-mono text-[10px] text-primary shrink-0">
                            Nginx proxy
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Connector: Frontend -> Backend (col 4) */}
                  <div
                    aria-hidden="true"
                    className="col-span-1 relative flex items-center justify-center"
                  >
                    <HorizontalFlowTrack
                      active={isEdgeActive("frontend-backend")}
                      highlighted={isHighlightedEdge("frontend-backend")}
                      animated={shouldAnimateEdge("frontend-backend")}
                      playing={effectivePlaying}
                      direction="right"
                      delayMs={250}
                    />
                    <span
                      className={`relative z-10 rounded-full border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap ${edgeTextClass(
                        "frontend-backend"
                      )}`}
                    >
                      /api/*
                    </span>
                    <ArrowRightIcon
                      className={`absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${edgeArrowColor(
                        "frontend-backend"
                      )}`}
                    />
                  </div>

                  {/* Backend API Node (cols 5-12) */}
                  <div className="col-span-8 flex">
                    <button
                      type="button"
                      onClick={() => setSelectedNode("backend")}
                      aria-pressed={selectedNode === "backend"}
                      className={nodeCardClass("backend")}
                    >
                      <div className="h-full flex flex-col justify-between gap-3">
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <span className="w-9 h-9 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <CpuIcon className="w-4 h-4" />
                            </span>
                            <div>
                              <p className="title-4 text-foreground">Backend API &amp; Orchestrator</p>
                              <p className="caption-5 text-muted-foreground">
                                Node.js 22 · Express · TypeScript · Drizzle ORM · BullMQ Producer
                              </p>
                            </div>
                          </div>
                          <span className="font-mono text-[11px] rounded-md bg-secondary px-2 py-0.5 text-foreground shrink-0">
                            :5001
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/70">
                          <div className="flex flex-wrap items-center gap-1.5">
                            {[
                              "JWT + X-Org-Id RBAC",
                              "Zod validation",
                              "Slot matching",
                              "Bull Board /admin/queues",
                            ].map((tag) => (
                              <span
                                key={tag}
                                className="rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-medium text-foreground"
                              >
                                {tag}
                              </span>
                            ))}
                          </div>
                          <span className="font-mono text-[11px] text-muted-foreground">
                            ai_hr_backend
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                {/* Orthogonal Bus Corridor between Row 1 and Row 2 */}
                <div aria-hidden="true" className="relative h-20 w-full">
                  {/* 1. Backend <-> PostgreSQL (Elbow from x=37.5% to x=12.5%) */}
                  <div className="absolute left-[37.5%] -translate-x-1/2 top-0 h-9 w-3 flex justify-center overflow-hidden">
                    <span
                      className={`w-[2px] h-full ${
                        isHighlightedEdge("backend-postgres")
                          ? "bg-primary"
                          : isEdgeActive("backend-postgres")
                          ? "bg-primary/40"
                          : "bg-border/60"
                      }`}
                    />
                    {shouldAnimateEdge("backend-postgres") && (
                      <span
                        className="absolute inset-0 animate-elbow-seg-1"
                        style={{
                          animationPlayState: effectivePlaying ? "running" : "paused",
                          animationDelay: "500ms",
                        }}
                      >
                        <span className="block w-2 h-2 rounded-full bg-primary mx-auto -mt-1 shadow-[0_0_8px_var(--primary)]" />
                      </span>
                    )}
                  </div>

                  <div className="absolute left-[12.5%] right-[62.5%] top-9 -translate-y-1/2 h-3 flex items-center overflow-hidden">
                    <span
                      className={`h-[2px] w-full ${
                        isHighlightedEdge("backend-postgres")
                          ? "bg-primary"
                          : isEdgeActive("backend-postgres")
                          ? "bg-primary/40"
                          : "bg-border/60"
                      }`}
                    />
                    {shouldAnimateEdge("backend-postgres") && (
                      <span
                        className="absolute inset-0 animate-elbow-seg-2"
                        style={{
                          animationPlayState: effectivePlaying ? "running" : "paused",
                          animationDelay: "500ms",
                        }}
                      >
                        <span className="absolute right-0 top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_var(--primary)]" />
                      </span>
                    )}
                  </div>

                  <div className="absolute left-[12.5%] -translate-x-1/2 top-9 bottom-0 w-3 flex justify-center overflow-hidden">
                    <span
                      className={`w-[2px] h-full ${
                        isHighlightedEdge("backend-postgres")
                          ? "bg-primary"
                          : isEdgeActive("backend-postgres")
                          ? "bg-primary/40"
                          : "bg-border/60"
                      }`}
                    />
                    {shouldAnimateEdge("backend-postgres") && (
                      <span
                        className="absolute inset-0 animate-elbow-seg-3"
                        style={{
                          animationPlayState: effectivePlaying ? "running" : "paused",
                          animationDelay: "500ms",
                        }}
                      >
                        <span className="block w-2 h-2 rounded-full bg-primary mx-auto -mt-1 shadow-[0_0_8px_var(--primary)]" />
                      </span>
                    )}
                  </div>

                  <ArrowDownIcon
                    className={`absolute left-[12.5%] -bottom-1 -translate-x-1/2 w-3.5 h-3.5 ${edgeArrowColor(
                      "backend-postgres"
                    )}`}
                  />
                  <span
                    className={`absolute left-[25%] top-9 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-0.5 font-mono text-[10px] whitespace-nowrap ${edgeTextClass(
                      "backend-postgres"
                    )}`}
                  >
                    SQL :5432
                  </span>

                  {/* 2. Backend -> Redis (Straight vertical at x=45.83%) */}
                  <div className="absolute inset-y-0 left-[45.83%] -translate-x-1/2 w-3">
                    <VerticalFlowTrack
                      active={isEdgeActive("backend-redis")}
                      highlighted={isHighlightedEdge("backend-redis")}
                      animated={shouldAnimateEdge("backend-redis")}
                      playing={effectivePlaying}
                      direction="down"
                      delayMs={550}
                    />
                  </div>
                  <ArrowDownIcon
                    className={`absolute left-[45.83%] -bottom-1 -translate-x-1/2 w-3.5 h-3.5 ${edgeArrowColor(
                      "backend-redis"
                    )}`}
                  />
                  <span
                    className={`absolute left-[45.83%] top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border px-2.5 py-0.5 font-mono text-[10px] whitespace-nowrap ${edgeTextClass(
                      "backend-redis"
                    )}`}
                  >
                    Enqueue job
                  </span>

                  {/* 3. AI Service -> Backend (Signed callback straight up at x=83.33%) */}
                  <div className="absolute inset-y-0 left-[83.33%] -translate-x-1/2 w-3">
                    <VerticalFlowTrack
                      active={isEdgeActive("ai-backend")}
                      highlighted={isHighlightedEdge("ai-backend")}
                      animated={shouldAnimateEdge("ai-backend")}
                      playing={effectivePlaying}
                      direction="up"
                      delayMs={1150}
                    />
                  </div>
                  <ArrowDownIcon
                    className={`absolute left-[83.33%] -top-1 -translate-x-1/2 rotate-180 w-3.5 h-3.5 ${edgeArrowColor(
                      "ai-backend"
                    )}`}
                  />
                  <span
                    className={`absolute left-[83.33%] top-1/2 -translate-x-1/2 -translate-y-1/2 inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 font-mono text-[10px] whitespace-nowrap ${edgeTextClass(
                      "ai-backend"
                    )}`}
                  >
                    <LockKeyIcon className="w-3 h-3 shrink-0" />
                    <span>Signed callback (x-internal-api-key)</span>
                  </span>
                </div>

                {/* Row 2: PostgreSQL | Redis | AI Service */}
                <div className="grid grid-cols-12 items-stretch">
                  {/* PostgreSQL (cols 1-3) */}
                  <div className="col-span-3 flex">
                    <button
                      type="button"
                      onClick={() => setSelectedNode("postgres")}
                      aria-pressed={selectedNode === "postgres"}
                      className={nodeCardClass("postgres")}
                    >
                      <div className="h-full flex flex-col justify-between gap-3">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <DatabaseIcon className="w-4 h-4" />
                            </span>
                            <span className="font-mono text-[11px] rounded-md bg-secondary px-2 py-0.5 text-foreground">
                              :5432
                            </span>
                          </div>
                          <div className="space-y-1">
                            <p className="title-4 text-foreground">PostgreSQL 16</p>
                            <p className="caption-5 text-muted-foreground">
                              Primary store · Drizzle schema
                            </p>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground truncate">
                            ai_hr_postgres
                          </span>
                          <span className="font-mono text-[10px] text-primary shrink-0">
                            Volume
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Spacer (col 4) */}
                  <div className="col-span-1" />

                  {/* Redis / BullMQ (cols 5-7) */}
                  <div className="col-span-3 flex">
                    <button
                      type="button"
                      onClick={() => setSelectedNode("redis")}
                      aria-pressed={selectedNode === "redis"}
                      className={nodeCardClass("redis")}
                    >
                      <div className="h-full flex flex-col justify-between gap-3">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                              <StackIcon className="w-4 h-4" />
                            </span>
                            <span className="font-mono text-[11px] rounded-md bg-secondary px-2 py-0.5 text-foreground">
                              :6379
                            </span>
                          </div>
                          <div className="space-y-1">
                            <p className="title-4 text-foreground">Redis 7 · BullMQ</p>
                            <p className="caption-5 text-muted-foreground">
                              screening-processing queue
                            </p>
                          </div>
                        </div>
                        <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground truncate">
                            ai_hr_redis
                          </span>
                          <span className="font-mono text-[10px] text-primary shrink-0">
                            Broker
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>

                  {/* Connector: Redis -> AI Service (col 8) */}
                  <div
                    aria-hidden="true"
                    className="col-span-1 relative flex items-center justify-center"
                  >
                    <HorizontalFlowTrack
                      active={isEdgeActive("redis-ai")}
                      highlighted={isHighlightedEdge("redis-ai")}
                      animated={shouldAnimateEdge("redis-ai")}
                      playing={effectivePlaying}
                      direction="right"
                      delayMs={850}
                    />
                    <span
                      className={`relative z-10 rounded-full border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap ${edgeTextClass(
                        "redis-ai"
                      )}`}
                    >
                      Consume
                    </span>
                    <ArrowRightIcon
                      className={`absolute right-0 top-1/2 -translate-y-1/2 w-3.5 h-3.5 ${edgeArrowColor(
                        "redis-ai"
                      )}`}
                    />
                  </div>

                  {/* AI Service (cols 9-12) */}
                  <div className="col-span-4 flex">
                    <button
                      type="button"
                      onClick={() => setSelectedNode("ai")}
                      aria-pressed={selectedNode === "ai"}
                      className={nodeCardClass("ai")}
                    >
                      <div className="h-full flex flex-col justify-between gap-3">
                        <div className="space-y-3">
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5">
                              <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                                <RobotIcon className="w-4 h-4" />
                              </span>
                              <div>
                                <p className="title-4 text-foreground">AI Screening Service</p>
                                <p className="caption-5 text-muted-foreground">
                                  Python 3.12 · FastAPI · LangGraph
                                </p>
                              </div>
                            </div>
                            <span className="font-mono text-[11px] rounded-md bg-secondary px-2 py-0.5 text-foreground shrink-0">
                              :8000
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-1.5">
                            {LANGGRAPH_STAGES.map((stage) => (
                              <span
                                key={stage}
                                className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-foreground"
                              >
                                {stage}
                              </span>
                            ))}
                          </div>
                        </div>

                        <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] text-muted-foreground truncate">
                            ai_hr_ai_service
                          </span>
                          <span className="font-mono text-[10px] text-primary shrink-0">
                            Concurrency 5
                          </span>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>
              </div>

              {/* Dashed Connectors down to Optional External Integrations */}
              <div aria-hidden="true" className="grid grid-cols-12 h-9">
                <div className="col-span-4 relative flex items-center justify-center">
                  <DashedIntegrationLine
                    active={isEdgeActive("ext-supabase")}
                    animated={shouldAnimateEdge("ext-supabase")}
                    playing={effectivePlaying}
                  />
                </div>
                <div className="col-span-4 relative flex items-center justify-center">
                  <DashedIntegrationLine
                    active={isEdgeActive("ext-oauth")}
                    animated={shouldAnimateEdge("ext-oauth")}
                    playing={effectivePlaying}
                  />
                </div>
                <div className="col-span-4 relative flex items-center justify-center">
                  <DashedIntegrationLine
                    active={isEdgeActive("ext-openai")}
                    animated={shouldAnimateEdge("ext-openai")}
                    playing={effectivePlaying}
                  />
                </div>
              </div>

              {/* Tier 3: Optional External Integrations */}
              <div className="grid grid-cols-12 gap-4">
                <div className="col-span-4">
                  <button
                    type="button"
                    onClick={() => setSelectedNode("supabase")}
                    aria-pressed={selectedNode === "supabase"}
                    className={nodeCardClass("supabase", true)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg border border-border bg-secondary text-foreground flex items-center justify-center shrink-0">
                          <CloudIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="title-4 text-foreground truncate">Supabase Storage</p>
                          <p className="caption-5 text-muted-foreground truncate">
                            Optional · Resume PDF bucket
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                        from Backend
                      </span>
                    </div>
                  </button>
                </div>

                <div className="col-span-4">
                  <button
                    type="button"
                    onClick={() => setSelectedNode("oauth")}
                    aria-pressed={selectedNode === "oauth"}
                    className={nodeCardClass("oauth", true)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg border border-border bg-secondary text-foreground flex items-center justify-center shrink-0">
                          <CalendarCheckIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="title-4 text-foreground truncate">
                            Google / Outlook / SMTP
                          </p>
                          <p className="caption-5 text-muted-foreground truncate">
                            Optional · OAuth, Calendar &amp; Email
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                        from Backend
                      </span>
                    </div>
                  </button>
                </div>

                <div className="col-span-4">
                  <button
                    type="button"
                    onClick={() => setSelectedNode("openai")}
                    aria-pressed={selectedNode === "openai"}
                    className={nodeCardClass("openai", true)}
                  >
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-8 h-8 rounded-lg border border-border bg-secondary text-foreground flex items-center justify-center shrink-0">
                          <RobotIcon className="w-4 h-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="title-4 text-foreground truncate">OpenAI API</p>
                          <p className="caption-5 text-muted-foreground truncate">
                            Optional · Mock mode when off
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[10px] text-muted-foreground shrink-0">
                        from AI Service
                      </span>
                    </div>
                  </button>
                </div>
              </div>
            </div>

            {/* Mobile & Tablet Architecture Flow (< lg) */}
            <div className="lg:hidden space-y-3">
              {/* Browser */}
              <button
                type="button"
                onClick={() => setSelectedNode("client")}
                className={nodeCardClass("client")}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                      <GlobeIcon className="w-4 h-4" />
                    </span>
                    <div>
                      <p className="title-4 text-foreground">Browser / Client</p>
                      <p className="caption-5 text-muted-foreground">Recruiters · Candidates</p>
                    </div>
                  </div>
                  <span className="font-mono text-[11px] text-primary">HTTP :3000</span>
                </div>
              </button>

              <MobileEdge
                label="HTTP :3000"
                active={isEdgeActive("client-frontend")}
                animated={shouldAnimateEdge("client-frontend")}
                playing={effectivePlaying}
                delayMs={0}
              />

              <div className="rounded-xl border border-dashed border-primary/35 bg-card/55 p-3.5 space-y-3">
                <p className="font-mono text-[11px] text-primary">docker network: ai_hr_network</p>

                <button
                  type="button"
                  onClick={() => setSelectedNode("frontend")}
                  className={nodeCardClass("frontend")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <CodeIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="title-4 text-foreground">Frontend SPA · Nginx</p>
                        <p className="caption-5 text-muted-foreground">React 18 · Vite · Tailwind</p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">:3000</span>
                  </div>
                </button>

                <MobileEdge
                  label="/api/* reverse proxy"
                  active={isEdgeActive("frontend-backend")}
                  animated={shouldAnimateEdge("frontend-backend")}
                  playing={effectivePlaying}
                  delayMs={250}
                />

                <button
                  type="button"
                  onClick={() => setSelectedNode("backend")}
                  className={nodeCardClass("backend")}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                        <CpuIcon className="w-4 h-4" />
                      </span>
                      <div>
                        <p className="title-4 text-foreground">Backend API</p>
                        <p className="caption-5 text-muted-foreground">
                          Node.js 22 · Express · Drizzle · BullMQ
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-[11px] text-muted-foreground">:5001</span>
                  </div>
                </button>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div className="space-y-2">
                    <MobileEdge
                      label="SQL :5432"
                      active={isEdgeActive("backend-postgres")}
                      animated={shouldAnimateEdge("backend-postgres")}
                      playing={effectivePlaying}
                      delayMs={500}
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedNode("postgres")}
                      className={nodeCardClass("postgres")}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <DatabaseIcon className="w-4 h-4" />
                          </span>
                          <div>
                            <p className="title-4 text-foreground">PostgreSQL 16</p>
                            <p className="caption-5 text-muted-foreground">Primary SQL store</p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">:5432</span>
                      </div>
                    </button>
                  </div>

                  <div className="space-y-2">
                    <MobileEdge
                      label="Enqueue job"
                      active={isEdgeActive("backend-redis")}
                      animated={shouldAnimateEdge("backend-redis")}
                      playing={effectivePlaying}
                      delayMs={550}
                    />
                    <button
                      type="button"
                      onClick={() => setSelectedNode("redis")}
                      className={nodeCardClass("redis")}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                            <StackIcon className="w-4 h-4" />
                          </span>
                          <div>
                            <p className="title-4 text-foreground">Redis 7 · BullMQ</p>
                            <p className="caption-5 text-muted-foreground">Screening queues</p>
                          </div>
                        </div>
                        <span className="font-mono text-[11px] text-muted-foreground">:6379</span>
                      </div>
                    </button>
                  </div>
                </div>

                <MobileEdge
                  label="Consume job -> Signed callback to Backend"
                  active={isEdgeActive("redis-ai") || isEdgeActive("ai-backend")}
                  animated={shouldAnimateEdge("redis-ai") || shouldAnimateEdge("ai-backend")}
                  playing={effectivePlaying}
                  delayMs={850}
                />

                <button
                  type="button"
                  onClick={() => setSelectedNode("ai")}
                  className={nodeCardClass("ai")}
                >
                  <div className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="w-8 h-8 rounded-lg border border-primary/20 bg-primary/10 text-primary flex items-center justify-center shrink-0">
                          <RobotIcon className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="title-4 text-foreground">AI Screening Service</p>
                          <p className="caption-5 text-muted-foreground">
                            Python 3.12 · FastAPI · LangGraph
                          </p>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-muted-foreground">:8000</span>
                    </div>
                    <div className="flex flex-wrap gap-1">
                      {LANGGRAPH_STAGES.map((stage) => (
                        <span
                          key={stage}
                          className="rounded-md border border-border bg-background px-2 py-0.5 font-mono text-[10px] text-foreground"
                        >
                          {stage}
                        </span>
                      ))}
                    </div>
                  </div>
                </button>
              </div>

              {/* Mobile Optional Integrations */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                {(["supabase", "oauth", "openai"] as const).map((extId) => {
                  const item = NODE_DETAILS[extId];
                  return (
                    <button
                      key={extId}
                      type="button"
                      onClick={() => setSelectedNode(extId)}
                      className={nodeCardClass(extId, true)}
                    >
                      <p className="title-4 text-foreground">{item.title}</p>
                      <p className="caption-5 text-muted-foreground mt-0.5">{item.container}</p>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Interactive Node Inspector Strip */}
          <div className="rounded-xl border border-border bg-background p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-3xl">
              <div className="flex flex-wrap items-center gap-2">
                <span className="caption-3 text-primary">Selected component</span>
                <span className="title-4 text-foreground">{inspected.title}</span>
                <span className="font-mono text-[11px] rounded-md border border-border bg-card px-2 py-0.5 text-muted-foreground">
                  {inspected.container}
                </span>
                <span className="font-mono text-[11px] rounded-md border border-primary/25 bg-primary/10 px-2 py-0.5 text-primary">
                  {inspected.port}
                </span>
                <span className="font-mono text-[11px] text-muted-foreground">
                  {inspected.directory}
                </span>
              </div>
              <p className="caption-2 text-muted-foreground">{inspected.description}</p>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              {inspected.highlights.map((item) => (
                <span
                  key={item}
                  className="rounded-full border border-border bg-card px-2.5 py-1 font-mono text-[11px] text-foreground"
                >
                  {item}
                </span>
              ))}
            </div>
          </div>
        </div>
      </div>
    </RevealSection>
  );
}

interface FlowTrackProps {
  active: boolean;
  highlighted: boolean;
  animated: boolean;
  playing: boolean;
  delayMs?: number;
}

function HorizontalFlowTrack({
  active,
  highlighted,
  animated,
  playing,
  direction = "right",
  delayMs = 0,
}: FlowTrackProps & { direction?: "right" | "left" }) {
  const trackColor = highlighted
    ? "bg-primary"
    : active
    ? "bg-primary/40"
    : "bg-border/60";

  return (
    <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 h-3 flex items-center overflow-hidden">
      <span className={`h-[2px] w-full ${trackColor}`} />
      {animated && (
        <span
          className={`absolute inset-0 ${
            direction === "right" ? "animate-flow-packet-right" : "animate-flow-packet-left"
          }`}
          style={{
            animationPlayState: playing ? "running" : "paused",
            animationDelay: `${delayMs}ms`,
          }}
        >
          <span
            className={`absolute top-1/2 -translate-y-1/2 w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_var(--primary)] ${
              direction === "right" ? "left-0" : "right-0"
            }`}
          />
        </span>
      )}
    </div>
  );
}

function VerticalFlowTrack({
  active,
  highlighted,
  animated,
  playing,
  direction = "down",
  delayMs = 0,
}: FlowTrackProps & { direction?: "down" | "up" }) {
  const trackColor = highlighted
    ? "bg-primary"
    : active
    ? "bg-primary/40"
    : "bg-border/60";

  return (
    <div className="absolute inset-y-0 left-1/2 -translate-x-1/2 w-3 flex justify-center overflow-hidden">
      <span className={`w-[2px] h-full ${trackColor}`} />
      {animated && (
        <span
          className={`absolute inset-0 ${
            direction === "down" ? "animate-flow-packet-down" : "animate-flow-packet-up"
          }`}
          style={{
            animationPlayState: playing ? "running" : "paused",
            animationDelay: `${delayMs}ms`,
          }}
        >
          <span
            className={`absolute left-1/2 -translate-x-1/2 w-2 h-2 rounded-full bg-primary shadow-[0_0_8px_var(--primary)] ${
              direction === "down" ? "top-0" : "bottom-0"
            }`}
          />
        </span>
      )}
    </div>
  );
}

function DashedIntegrationLine({
  active,
  animated,
  playing,
}: {
  active: boolean;
  animated: boolean;
  playing: boolean;
}) {
  return (
    <svg
      viewBox="0 0 16 36"
      className={`w-4 h-full overflow-visible ${active ? "text-primary/65" : "text-border/60"}`}
    >
      <line
        x1="8"
        y1="0"
        x2="8"
        y2="36"
        stroke="currentColor"
        strokeWidth="2"
        strokeDasharray="4 4"
        className={animated ? "animate-flow-dash-down" : ""}
        style={animated ? { animationPlayState: playing ? "running" : "paused" } : undefined}
      />
    </svg>
  );
}

function MobileEdge({
  label,
  active,
  animated,
  playing,
  delayMs = 0,
}: {
  label: string;
  active: boolean;
  animated: boolean;
  playing: boolean;
  delayMs?: number;
}) {
  return (
    <div aria-hidden="true" className="flex flex-col items-center justify-center py-0.5">
      <div className="relative h-6 w-3 flex justify-center overflow-hidden">
        <span className={`w-[2px] h-full ${active ? "bg-primary/40" : "bg-border/60"}`} />
        {animated && (
          <span
            className="absolute inset-0 animate-flow-packet-down"
            style={{
              animationPlayState: playing ? "running" : "paused",
              animationDelay: `${delayMs}ms`,
            }}
          >
            <span className="block w-1.5 h-1.5 rounded-full bg-primary mx-auto shadow-[0_0_6px_var(--primary)]" />
          </span>
        )}
      </div>
      <div className="flex items-center justify-center gap-1.5 -mt-0.5">
        <ArrowDownIcon className={`w-3.5 h-3.5 ${active ? "text-primary" : "text-border"}`} />
        <span
          className={`rounded-full border px-2.5 py-0.5 font-mono text-[10px] ${
            active
              ? "border-primary/35 bg-primary/10 text-primary"
              : "border-border bg-card text-muted-foreground"
          }`}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
