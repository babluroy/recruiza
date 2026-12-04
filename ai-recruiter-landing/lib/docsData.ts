export type DocIconName =
  | "book"
  | "cpu"
  | "terminal"
  | "sliders"
  | "key"
  | "robot"
  | "calendar"
  | "code"
  | "git";

export type DocBlock =
  | {
      type: "paragraph";
      text: string;
    }
  | {
      type: "heading";
      id: string;
      title: string;
    }
  | {
      type: "code";
      language: string;
      filename?: string;
      code: string;
    }
  | {
      type: "callout";
      tone: "info" | "tip" | "warning";
      title: string;
      text: string;
    }
  | {
      type: "list";
      ordered?: boolean;
      items: { title?: string; text: string }[];
    }
  | {
      type: "table";
      headers: string[];
      rows: string[][];
    }
  | {
      type: "cards";
      items: {
        title: string;
        badge?: string;
        description: string;
        href?: string;
      }[];
    };

export interface DocPage {
  slug: string;
  title: string;
  shortTitle: string;
  group: "Getting Started" | "Configuration & Core" | "Reference & Community";
  icon: DocIconName;
  badge?: string;
  summary: string;
  keywords: string[];
  blocks: DocBlock[];
}

export const DOC_GROUPS: DocPage["group"][] = [
  "Getting Started",
  "Configuration & Core",
  "Reference & Community",
];

export const DOC_PAGES: DocPage[] = [
  {
    slug: "quickstart",
    title: "Quickstart with Docker",
    shortTitle: "Quickstart",
    group: "Getting Started",
    icon: "terminal",
    badge: "Recommended",
    summary:
      "Boot the entire Recruiza stack — PostgreSQL, Redis, Express Backend, LangGraph AI Service, and React Frontend — with a single Docker Compose command.",
    keywords: ["docker", "compose", "install", "quickstart", "setup", "start", "troubleshooting"],
    blocks: [
      {
        type: "heading",
        id: "prerequisites",
        title: "Prerequisites",
      },
      {
        type: "list",
        items: [
          {
            title: "Docker & Docker Compose v2",
            text: "Ensure Docker Engine or Docker Desktop is installed and running.",
          },
          {
            title: "Git",
            text: "Used to clone the repository and manage branches for local customization.",
          },
        ],
      },
      {
        type: "heading",
        id: "configure-env",
        title: "1. Clone & configure environment variables",
      },
      {
        type: "paragraph",
        text: "Clone the Recruiza repository (https://github.com/babluroy/recruiza) and copy the root .env.example template into .env before starting the containers. Secrets are injected at runtime and are never baked into Docker images.",
      },
      {
        type: "code",
        language: "bash",
        filename: "terminal",
        code: `git clone https://github.com/babluroy/recruiza.git
cd recruiza
cp .env.example .env`,
      },
      {
        type: "callout",
        tone: "warning",
        title: "Quote values containing spaces",
        text: 'If an environment value contains spaces or angle brackets (for example SMTP_FROM), wrap the entire value in double quotes: SMTP_FROM="Recruiza <noreply@example.com>".',
      },
      {
        type: "heading",
        id: "build-and-start",
        title: "2. Build and start all containers",
      },
      {
        type: "paragraph",
        text: "Run Docker Compose in detached mode. On first boot, the backend entrypoint automatically pushes the Drizzle PostgreSQL schema via Backend/docker-entrypoint.sh.",
      },
      {
        type: "code",
        language: "bash",
        filename: "terminal",
        code: `docker compose up -d --build
docker compose ps`,
      },
      {
        type: "heading",
        id: "access-endpoints",
        title: "3. Access local services",
      },
      {
        type: "table",
        headers: ["Application", "Local URL", "Notes"],
        rows: [
          ["Frontend Web UI", "http://localhost:3000", "Recruiter workspace & public apply pages"],
          ["Backend API", "http://localhost:5001/api", "Health check available at /api/health"],
          [
            "Bull Board Queues",
            "http://localhost:5001/admin/queues",
            "Protected by BULL_BOARD_USERNAME / BULL_BOARD_PASSWORD",
          ],
          ["AI Service Swagger", "http://localhost:8000/docs", "Interactive FastAPI OpenAPI docs"],
          ["AI Service Health", "http://localhost:8000/api/v1/health", "FastAPI readiness probe"],
        ],
      },
      {
        type: "heading",
        id: "common-commands",
        title: "4. Useful Docker commands",
      },
      {
        type: "code",
        language: "bash",
        filename: "docker-reference.sh",
        code: `# Stream logs across all containers
docker compose logs -f

# Rebuild a single service after making code changes
docker compose up -d --build backend

# Stop containers while preserving Postgres and Redis volumes
docker compose down

# Full reset (removes containers, network, and persisted database volumes)
docker compose down -v`,
      },
      {
        type: "callout",
        tone: "info",
        title: "Port 6379 already allocated?",
        text: "If another Redis server is already listening on port 6379 on your host machine, set REDIS_PORT=6380 in your root .env. Containers still communicate internally over redis:6379.",
      },
    ],
  },
  {
    slug: "introduction",
    title: "Introduction to Recruiza",
    shortTitle: "Introduction",
    group: "Getting Started",
    icon: "book",
    badge: "Open Source",
    summary:
      "An open-source, self-hostable AI recruitment platform covering shareable job links, automated resume screening, multi-round ATS pipelines, and conflict-free interview scheduling.",
    keywords: ["overview", "open source", "ats", "self host", "recruiza", "features"],
    blocks: [
      {
        type: "paragraph",
        text: "Recruiza is built as a modular multi-service platform designed for hiring teams, agencies, and contributors who want full control over their recruitment workflow and candidate data. You can run the entire stack locally or on your own infrastructure with Docker Compose.",
      },
      {
        type: "heading",
        id: "what-is-included",
        title: "What is included",
      },
      {
        type: "cards",
        items: [
          {
            title: "Public Job Links",
            badge: "Frontend + Backend",
            description:
              "Publish a job post to generate an unauthenticated apply URL. Candidates upload resumes and pick preferred time windows without creating an account.",
            href: "/docs/api-reference",
          },
          {
            title: "LangGraph AI Screening",
            badge: "Python + BullMQ",
            description:
              "Every PDF resume is queued in Redis and evaluated by a 3-stage LangGraph pipeline that scores fit, matched skills, gaps, and summaries.",
            href: "/docs/ai-screening-pipeline",
          },
          {
            title: "Automated Scheduling",
            badge: "Calendar Sync",
            description:
              "Matches candidate slot preferences against interviewer availability windows, prevents double booking, and generates .ics, Google, and Outlook links.",
            href: "/docs/scheduling-and-calendars",
          },
          {
            title: "Multi-Workspace RBAC",
            badge: "PostgreSQL + Drizzle",
            description:
              "Strict tenant isolation via X-Org-Id headers with Owner, Admin, and Interviewer roles across separate company workspaces.",
            href: "/docs/architecture",
          },
        ],
      },
      {
        type: "heading",
        id: "human-in-the-loop",
        title: "Human-in-the-loop by design",
      },
      {
        type: "paragraph",
        text: "Recruiza never hides applicants behind opaque black-box rejections. Every candidate remains visible in your ATS board and list views alongside their structured fit score, extracted skills, and screening notes. Recruiters and hiring managers retain full override authority at every stage.",
      },
      {
        type: "callout",
        tone: "tip",
        title: "Zero-token local testing",
        text: "Set USE_STATIC_SCREENING=True in your root .env to test the entire Redis/BullMQ queue and screening callback flow locally without spending OpenAI API credits.",
      },
    ],
  },
  {
    slug: "architecture",
    title: "System Architecture",
    shortTitle: "Architecture",
    group: "Getting Started",
    icon: "cpu",
    badge: "Microservices",
    summary:
      "How the React SPA, Express API, PostgreSQL, Redis/BullMQ queue, and Python LangGraph AI worker communicate across containers.",
    keywords: ["architecture", "services", "postgres", "redis", "bullmq", "nginx", "ports"],
    blocks: [
      {
        type: "paragraph",
        text: "The platform runs as five coordinated services on a shared Docker bridge network (ai_hr_network). Nginx serves the React frontend and reverse-proxies /api/* traffic to the Express backend, while asynchronous resume screening runs decoupled over Redis and BullMQ.",
      },
      {
        type: "heading",
        id: "service-topology",
        title: "Service topology & ports",
      },
      {
        type: "table",
        headers: ["Service", "Container Name", "Default Port", "Stack & Responsibility"],
        rows: [
          [
            "Frontend",
            "ai_hr_frontend",
            "3000",
            "React 18, Vite, TypeScript, TailwindCSS served via Nginx (proxies /api/ to backend:5001)",
          ],
          [
            "Backend",
            "ai_hr_backend",
            "5001",
            "Node.js 22, Express, TypeScript, Drizzle ORM, BullMQ producer, Bull Board (/admin/queues)",
          ],
          [
            "AI Service",
            "ai_hr_ai_service",
            "8000",
            "Python 3.12, FastAPI, BullMQ worker, LangGraph 3-stage resume screening pipeline",
          ],
          [
            "PostgreSQL",
            "ai_hr_postgres",
            "5432",
            "PostgreSQL 16 primary store (users, orgs, job_posts, job_applications, interviews)",
          ],
          [
            "Redis",
            "ai_hr_redis",
            "6379",
            "Redis 7 message broker & job queue (screening-processing, process-screening)",
          ],
        ],
      },
      {
        type: "heading",
        id: "repository-layout",
        title: "Repository directory structure",
      },
      {
        type: "code",
        language: "text",
        filename: "Development/",
        code: `Development/
├── Frontend/              # React + Vite SPA, TailwindCSS, & Nginx Dockerfile
├── Backend/               # Express + Drizzle ORM API, BullMQ producer & Node 22 Dockerfile
├── Ai/                    # FastAPI + LangGraph worker & Python 3.12 Dockerfile
├── ai-recruiter-landing/  # Next.js 16 marketing site & open-source documentation
├── docker-compose.yml     # Multi-container stack orchestration
├── .env.example           # Root environment template (copy to .env)
└── .dockerignore          # Excludes local .env files and build artifacts from images`,
      },
      {
        type: "heading",
        id: "request-lifecycle",
        title: "Application & screening data flow",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Candidate submits public application",
            text: "Frontend posts multipart form data (resume PDF + slot preferences) to POST /api/job-applications.",
          },
          {
            title: "Backend persists & enqueues job",
            text: "Express validates input with Zod, stores the application in PostgreSQL, optionally uploads the PDF to Supabase Storage, and pushes a screening job onto Redis via BullMQ.",
          },
          {
            title: "AI Worker evaluates resume",
            text: "The Python BullMQ consumer picks up the job, runs extractRequirements, parseResume, and evaluateCandidate in LangGraph.",
          },
          {
            title: "Signed internal callback",
            text: "The AI service sends structured fit scores and summaries back to POST /api/job-applications/:id/ai-screening-result authenticated with x-internal-api-key.",
          },
        ],
      },
    ],
  },
  {
    slug: "local-development",
    title: "Manual Local Development",
    shortTitle: "Local Development",
    group: "Getting Started",
    icon: "sliders",
    summary:
      "Run Backend, AI Service, and Frontend directly on your machine with hot-reloading while using Docker or local instances for PostgreSQL and Redis.",
    keywords: ["local", "dev", "nodemon", "vite", "uvicorn", "drizzle", "migrations"],
    blocks: [
      {
        type: "paragraph",
        text: "If you are actively developing features across the React frontend, Express API, or Python LangGraph nodes, running each service natively gives instant hot-reload feedback.",
      },
      {
        type: "heading",
        id: "infra-dependencies",
        title: "1. Start PostgreSQL & Redis",
      },
      {
        type: "paragraph",
        text: "You can start just the database and broker containers using Docker Compose while keeping application processes on your host:",
      },
      {
        type: "code",
        language: "bash",
        filename: "terminal",
        code: `docker compose up -d postgres redis`,
      },
      {
        type: "heading",
        id: "backend-dev",
        title: "2. Backend API (Node.js 22 + Drizzle)",
      },
      {
        type: "code",
        language: "bash",
        filename: "Backend/",
        code: `cd Backend
cp .env.example .env
npm install

# Push Drizzle schema to PostgreSQL
npm run db:push

# Start Express dev server with nodemon on port 5001
npm run dev`,
      },
      {
        type: "heading",
        id: "ai-service-dev",
        title: "3. AI Screening Service (Python 3.12 + FastAPI)",
      },
      {
        type: "code",
        language: "bash",
        filename: "Ai/",
        code: `cd Ai
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env

# Run FastAPI + embedded BullMQ worker on port 8000
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000`,
      },
      {
        type: "callout",
        tone: "tip",
        title: "Standalone BullMQ worker",
        text: "To scale or debug the Redis worker separately from the FastAPI HTTP server, set BULLMQ_WORKER_ENABLED=False in Ai/.env and run python -m app.graphs.screening.nodes in a separate terminal.",
      },
      {
        type: "heading",
        id: "frontend-dev",
        title: "4. Frontend SPA (React + Vite)",
      },
      {
        type: "code",
        language: "bash",
        filename: "Frontend/",
        code: `cd Frontend
cp .env.example .env
npm install
npm run dev`,
      },
    ],
  },
  {
    slug: "environment-variables",
    title: "Environment Variables",
    shortTitle: "Environment Variables",
    group: "Configuration & Core",
    icon: "key",
    badge: "Reference",
    summary:
      "Complete reference for root .env variables controlling database connections, JWT authentication, AI screening mode, storage, OAuth, and email delivery.",
    keywords: ["env", "secrets", "jwt", "openai", "supabase", "oauth", "smtp", "resend"],
    blocks: [
      {
        type: "paragraph",
        text: "All Docker Compose services read configuration from the root .env file. Below is the complete reference mapped to .env.example.",
      },
      {
        type: "heading",
        id: "core-infrastructure",
        title: "Core infrastructure & security",
      },
      {
        type: "table",
        headers: ["Variable", "Default", "Purpose"],
        rows: [
          ["POSTGRES_USER", "postgres", "PostgreSQL database user"],
          ["POSTGRES_PASSWORD", "postgres", "PostgreSQL database password"],
          ["POSTGRES_DB", "ai_hr_recruiter", "Primary database name"],
          ["POSTGRES_PORT", "5432", "Host port mapped to PostgreSQL"],
          ["REDIS_PORT", "6379", "Host port mapped to Redis"],
          ["BACKEND_PORT", "5001", "Host port for Express API"],
          ["JWT_SECRET", "change_me", "Signing secret for user session JWTs"],
          ["JWT_EXPIRES_IN", "7d", "JWT access token lifetime"],
          [
            "INTERNAL_API_KEY",
            "change_me",
            "Shared secret authenticating AI service callbacks to Backend",
          ],
          ["BULL_BOARD_USERNAME", "admin", "Basic auth username for /admin/queues"],
          ["BULL_BOARD_PASSWORD", "admin123", "Basic auth password for /admin/queues"],
        ],
      },
      {
        type: "heading",
        id: "ai-and-frontend",
        title: "AI screening & frontend URLs",
      },
      {
        type: "table",
        headers: ["Variable", "Default", "Purpose"],
        rows: [
          ["FRONTEND_PORT", "3000", "Host port for Frontend Nginx server"],
          ["FRONTEND_URL", "http://localhost:3000", "Used in OAuth redirects and email links"],
          ["VITE_API_URL", "http://localhost:5001/api", "Build-time API base URL for Vite"],
          ["AI_PORT", "8000", "Host port for FastAPI AI service"],
          [
            "USE_STATIC_SCREENING",
            "True",
            "True = deterministic offline mock scoring; False = live OpenAI evaluation",
          ],
          ["OPENAI_API_KEY", "(empty)", "Required when USE_STATIC_SCREENING=False"],
        ],
      },
      {
        type: "heading",
        id: "optional-integrations",
        title: "Optional integrations (Storage, OAuth, Email)",
      },
      {
        type: "table",
        headers: ["Variable Group", "Keys", "Notes"],
        rows: [
          [
            "Supabase Storage",
            "SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY",
            "Optional cloud object storage for candidate PDF resumes",
          ],
          [
            "Google OAuth",
            "GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI",
            "Enables Google Sign-In and Google Calendar / Meet sync",
          ],
          [
            "Outlook / MS Graph",
            "OUTLOOK_CLIENT_ID, OUTLOOK_CLIENT_SECRET, OUTLOOK_REDIRECT_URI, OUTLOOK_TENANT_ID",
            "Enables Microsoft OAuth and Teams / Outlook calendar sync",
          ],
          [
            "Email Delivery",
            "SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, SMTP_FROM, RESEND_API_KEY",
            "Supports Nodemailer (SMTP) or Resend API for invites and magic links",
          ],
        ],
      },
    ],
  },
  {
    slug: "ai-screening-pipeline",
    title: "AI Screening Pipeline",
    shortTitle: "AI Screening Pipeline",
    group: "Configuration & Core",
    icon: "robot",
    badge: "LangGraph",
    summary:
      "Deep dive into the BullMQ queue consumer, 3-stage LangGraph workflow, static vs LLM scoring modes, and Backend callback contract.",
    keywords: ["langgraph", "bullmq", "openai", "resume", "pdf", "pypdf", "screening", "worker"],
    blocks: [
      {
        type: "paragraph",
        text: "When a candidate submits an application, Recruiza offloads resume parsing and evaluation to the Python AI service so public submission requests stay fast and resilient.",
      },
      {
        type: "heading",
        id: "langgraph-stages",
        title: "3-stage LangGraph workflow",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "extractRequirements",
            text: "Normalizes job description criteria, mandatory and preferred skills, minimum experience, and compensation or notice expectations.",
          },
          {
            title: "parseResume",
            text: "Downloads the submitted PDF resume (or reads local file buffer) and extracts structured text using pypdf.",
          },
          {
            title: "evaluateCandidate",
            text: "Scores candidate fit (0–100), extracts matched skills and gaps, generates a concise summary, and outputs a screening recommendation.",
          },
        ],
      },
      {
        type: "heading",
        id: "queue-architecture",
        title: "BullMQ queues & monitoring",
      },
      {
        type: "paragraph",
        text: "The Backend producer enqueues jobs into the screening-processing queue via Redis. The AI Service consumes both screening-processing and process-screening queues with configurable concurrency (BULLMQ_CONCURRENCY=5 by default).",
      },
      {
        type: "code",
        language: "ts",
        filename: "Backend/src/queues/screening.ts",
        code: `export const screeningQueue = new Queue("screening-processing", {
  connection,
});`,
      },
      {
        type: "paragraph",
        text: "You can inspect active, completed, and failed screening jobs in real time using the built-in Bull Board UI at http://localhost:5001/admin/queues.",
      },
      {
        type: "heading",
        id: "internal-callback",
        title: "Backend webhook callback",
      },
      {
        type: "paragraph",
        text: "Once evaluateCandidate completes, the AI worker posts the structured payload to POST /api/job-applications/:id/ai-screening-result with the x-internal-api-key header matching INTERNAL_API_KEY.",
      },
    ],
  },
  {
    slug: "scheduling-and-calendars",
    title: "Scheduling & Calendars",
    shortTitle: "Scheduling & Calendars",
    group: "Configuration & Core",
    icon: "calendar",
    summary:
      "How availability-matched Round 1 booking works, conflict prevention, RFC 5545 .ics generation, and 1-click Google and Outlook calendar links.",
    keywords: ["calendar", "scheduling", "ics", "google meet", "outlook", "teams", "availability"],
    blocks: [
      {
        type: "paragraph",
        text: "Recruiza eliminates back-and-forth scheduling emails by capturing candidate time preferences up front and matching them against live interviewer availability.",
      },
      {
        type: "heading",
        id: "availability-matching",
        title: "Availability windows & conflict detection",
      },
      {
        type: "list",
        items: [
          {
            title: "Interviewer rosters",
            text: "Interviewers configure recurring weekly schedules or date-specific availability windows in their workspace profile.",
          },
          {
            title: "Candidate slot preferences",
            text: "On the public job apply page, candidates select preferred interview slots alongside their resume upload.",
          },
          {
            title: "Double-booking prevention",
            text: "The scheduling service validates open interviewer windows against already booked interviews before confirming a slot.",
          },
        ],
      },
      {
        type: "heading",
        id: "calendar-exports",
        title: "Calendar invites & video rooms",
      },
      {
        type: "paragraph",
        text: "Confirmed interviews automatically generate video meeting links and deliver calendar metadata through three mechanisms:",
      },
      {
        type: "table",
        headers: ["Mechanism", "Endpoint / Standard", "Details"],
        rows: [
          [
            "iCalendar (.ics)",
            "GET /api/interviews/:interviewId/export.ics",
            "RFC 5545 standard .ics downloadable file and MIME email attachment",
          ],
          [
            "1-Click Web Links",
            "GET /api/interviews/:interviewId/calendar-links",
            "Pre-filled add-to-calendar URLs for Google Calendar, Outlook.com, and Office 365",
          ],
          [
            "Direct Calendar Sync",
            "POST /api/interviews/:interviewId/sync-calendar",
            "Creates and updates events directly via Google Calendar or Microsoft Graph OAuth",
          ],
        ],
      },
    ],
  },
  {
    slug: "api-reference",
    title: "API Reference",
    shortTitle: "API Reference",
    group: "Reference & Community",
    icon: "code",
    badge: "REST",
    summary:
      "Overview of Backend REST route namespaces, authentication headers, multi-tenant workspace scoping, and FastAPI AI endpoints.",
    keywords: ["api", "rest", "endpoints", "routes", "headers", "x-org-id", "bearer", "swagger"],
    blocks: [
      {
        type: "heading",
        id: "auth-and-tenancy",
        title: "Authentication & multi-tenant headers",
      },
      {
        type: "paragraph",
        text: "Protected organization endpoints require a Bearer JWT token and an explicit workspace identifier header so users belonging to multiple organizations never leak data across tenants.",
      },
      {
        type: "code",
        language: "http",
        filename: "headers.http",
        code: `Authorization: Bearer <your_jwt_token>
X-Org-Id: <organization_uuid>`,
      },
      {
        type: "heading",
        id: "backend-routes",
        title: "Backend API routes (/api)",
      },
      {
        type: "table",
        headers: ["Prefix", "Access", "Capabilities"],
        rows: [
          ["/api/health", "Public", "Service health and database connectivity check"],
          [
            "/api/auth",
            "Public / JWT",
            "Register, register-with-org, login, Google & Outlook OAuth, passwordless magic links, /me",
          ],
          ["/api/orgs", "JWT", "Create and manage organization workspaces"],
          ["/api/org-members", "JWT + X-Org-Id", "Invite team members and manage Owner/Admin/Interviewer roles"],
          ["/api/job-posts", "Public / Org", "Public job view (/public/:id) and full recruiter CRUD"],
          [
            "/api/job-applications",
            "Public / Org / Internal",
            "Candidate submission, resume upload, ATS status & decisions, round management, AI callback",
          ],
          [
            "/api/interviews",
            "Org / Token",
            "List, cancel, submit scorecard feedback, sync calendars, export .ics",
          ],
          ["/api/interviewers", "JWT + X-Org-Id", "Interviewer roster and availability slot windows"],
        ],
      },
      {
        type: "heading",
        id: "ai-endpoints",
        title: "AI Service endpoints (:8000/api/v1)",
      },
      {
        type: "table",
        headers: ["Method & Path", "Purpose"],
        rows: [
          ["GET /api/v1/health", "FastAPI health & worker readiness status"],
          ["POST /api/v1/screen", "Synchronous LangGraph screening endpoint returning ScreeningResponse"],
          ["GET /docs", "Interactive OpenAPI (Swagger UI) documentation"],
        ],
      },
    ],
  },
  {
    slug: "contributing",
    title: "Contributing & Open Source",
    shortTitle: "Contributing",
    group: "Reference & Community",
    icon: "git",
    badge: "Community",
    summary:
      "Guidelines for contributing code, running tests across Backend, AI Service, and Frontend, and keeping pull requests clean and verifiable.",
    keywords: ["contributing", "open source", "pr", "tests", "pytest", "build", "lint"],
    blocks: [
      {
        type: "paragraph",
        text: "Contributions of all kinds are welcome at https://github.com/babluroy/recruiza — from bug fixes and LangGraph screening improvements to new calendar integrations and documentation updates.",
      },
      {
        type: "heading",
        id: "contribution-workflow",
        title: "Pull request workflow",
      },
      {
        type: "list",
        ordered: true,
        items: [
          {
            title: "Fork & branch",
            text: "Create a focused feature or fix branch from main (for example feat/outlook-sync or fix/resume-parser).",
          },
          {
            title: "Keep secrets out of git",
            text: "Never commit .env files or credentials. Update .env.example if you introduce a new configuration key.",
          },
          {
            title: "Verify builds & tests",
            text: "Run TypeScript builds, ESLint, and Python pytest suites for every service you modify before opening a pull request.",
          },
        ],
      },
      {
        type: "heading",
        id: "verification-commands",
        title: "Verification commands",
      },
      {
        type: "code",
        language: "bash",
        filename: "verify.sh",
        code: `# Backend TypeScript compile check
cd Backend && npm run build

# Frontend TypeScript & Vite production build
cd Frontend && npm run build

# AI Service unit & worker tests (with static screening enabled)
cd Ai && source .venv/bin/activate && pytest

# Landing & Docs Next.js lint and production build
cd ai-recruiter-landing && npm run lint && npm run build`,
      },
      {
        type: "callout",
        tone: "tip",
        title: "Need help getting started?",
        text: "Use USE_STATIC_SCREENING=True for fast local iteration on AI queue workflows without needing external API keys.",
      },
    ],
  },
];

export function getDocBySlug(slug: string): DocPage | undefined {
  return DOC_PAGES.find((doc) => doc.slug === slug);
}

export function getAdjacentDocs(slug: string): {
  prev: DocPage | null;
  next: DocPage | null;
} {
  const index = DOC_PAGES.findIndex((doc) => doc.slug === slug);
  if (index === -1) {
    return { prev: null, next: null };
  }
  return {
    prev: index > 0 ? DOC_PAGES[index - 1] : null,
    next: index < DOC_PAGES.length - 1 ? DOC_PAGES[index + 1] : null,
  };
}
