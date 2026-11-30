# 🚀 AI HR Recruiter Agent - Frontend Application

A modern, high-performance recruitment and applicant tracking web application built with **React 18**, **TypeScript**, **Tailwind CSS**, and **shadcn/ui** design patterns, connected to the Express + Drizzle PostgreSQL backend and FastAPI AI screening engine.

---

## 🛠️ Tech Stack & Architecture

- **Framework**: Vite + React 18 + TypeScript
- **Styling**: Tailwind CSS + CSS Variables (`hsl(...)`) + `tailwindcss-animate`
- **UI Components**: shadcn/ui (Radix UI primitives + Lucide React icons)
- **Data Fetching & Caching**: TanStack Query (React Query v5) with optimistic updates
- **Tables & Drag-and-Drop**: TanStack Table v8 & `@hello-pangea/dnd` (for interactive ATS Kanban pipeline)
- **Client State**: Zustand (Multi-tenant Organization selection & JWT Auth session)
- **HTTP Client**: Axios with automatic JWT `Bearer` token & `X-Org-Id` tenant header injection
- **Routing**: React Router DOM v6 with Protected Layout Guards and Admin/Member role restrictions
- **Notifications**: Sonner toast notifications

---

## 📁 Directory Structure

```text
Frontend/
├── src/
│   ├── api/                           # API client layer mapped to backend endpoints
│   │   ├── auth.api.ts                # Login, register, Google/Outlook OAuth, magic links
│   │   ├── org.api.ts                 # Orgs and org members management
│   │   ├── jobPost.api.ts             # Job postings CRUD & round definitions
│   │   ├── application.api.ts         # Candidates, AI screening scores, ATS decisions
│   │   ├── interviewer.api.ts         # Technical interviewers & availability windows
│   │   └── interview.api.ts           # Scheduled interviews, calendar sync & feedback
│   ├── components/
│   │   ├── applications/              # ATS application dialogs
│   │   │   ├── AddCandidateDialog.tsx     # Manual candidate entry & resume upload
│   │   │   └── CandidateDetailDialog.tsx  # Detailed AI match breakdown & stage controls
│   │   ├── jobs/
│   │   │   └── ShareJobModal.tsx      # Public job application link sharing & copying
│   │   ├── layouts/
│   │   │   ├── AppLayout.tsx          # Dashboard layout (Sidebar + Header + Outlet)
│   │   │   └── AuthLayout.tsx         # Centered card layout for authentication
│   │   ├── shared/
│   │   │   ├── Navbar.tsx             # Top navigation with OrgSwitcher & user avatar
│   │   │   ├── Sidebar.tsx            # Left navigation panel with active badge indicators
│   │   │   ├── OrgSwitcher.tsx        # Multi-tenant workspace switcher & creator
│   │   │   ├── SkeletonLoaders.tsx    # Shimmer loaders for dashboard and tables
│   │   │   └── StatusBadge.tsx        # Color-coded badges for candidate & job statuses
│   │   └── ui/                        # Core UI components (button, card, dialog, input, etc.)
│   ├── lib/
│   │   ├── axios.ts                   # Axios interceptors for auth & X-Org-Id headers
│   │   └── utils.ts                   # clsx + twMerge cn() helper
│   ├── pages/
│   │   ├── auth/
│   │   │   ├── LoginPage.tsx          # Email/Password, OAuth, and Magic Link login
│   │   │   ├── RegisterPage.tsx       # Account creation & organization setup
│   │   │   └── OAuthCallbackPage.tsx  # Google/Outlook & magic link redirect handler
│   │   ├── dashboard/
│   │   │   └── DashboardPage.tsx      # KPI cards, hiring funnels & recent applications
│   │   ├── jobs/
│   │   │   ├── JobListPage.tsx        # Job postings directory & status filters
│   │   │   ├── CreateJobPage.tsx      # New job posting wizard with round configurations
│   │   │   ├── EditJobPage.tsx        # Edit existing job details & rounds
│   │   │   ├── JobDetailPage.tsx      # Comprehensive job view & applicant pipeline shortcut
│   │   │   └── PublicJobApplyPage.tsx # Public-facing candidate job application portal
│   │   ├── applications/
│   │   │   └── ApplicationPipelinePage.tsx # Interactive drag-and-drop Kanban ATS board
│   │   ├── interviewers/
│   │   │   └── InterviewersPage.tsx   # Interviewer roster & weekly availability matrix
│   │   ├── interviews/
│   │   │   └── InterviewsPage.tsx     # Interview schedule, calendar sync & feedback dialogs
│   │   ├── organization/
│   │   │   └── OrgSettingsPage.tsx    # Workspace settings, member invites & roles
│   │   └── profile/
│   │       └── ProfilePage.tsx        # User profile & Google/Outlook calendar connections
│   ├── store/
│   │   ├── authStore.ts               # User profile, JWT token, and session storage
│   │   └── orgStore.ts                # Active organization selection state
│   ├── types/
│   │   └── index.ts                   # TypeScript interfaces matching backend models
│   ├── App.tsx                        # Central Router & QueryClient provider
│   ├── main.tsx                       # App entry point
│   └── index.css                      # Global styles & Tailwind CSS theme variables
├── .env.example                       # Environment template
├── .env                               # Active local environment
├── nginx.conf                         # Production Nginx reverse proxy configuration
├── Dockerfile                         # Multi-stage production container build
├── package.json
├── tailwind.config.js                 # Design tokens & color system
├── tsconfig.json
└── vite.config.ts                     # Vite config with path aliases & dev proxy
```

---

## ⚡ Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Copy `.env.example` to `.env`:
```bash
cp .env.example .env
```

Set the backend API endpoint (default: `http://localhost:5001/api`):
```env
VITE_API_URL=http://localhost:5001/api
```

### 3. Start Development Server
```bash
npm run dev
```
The application will be running at [http://localhost:3000](http://localhost:3000).

### 4. Build for Production
```bash
# Type check and build bundle into dist/
npm run build

# Preview production build locally
npm run preview
```

---

## 🌐 Application Routes Overview

| Route | Access | Description |
|---|---|---|
| `/login` | Public | Sign in via Email/Password, Google, Outlook, or Magic Link |
| `/register` | Public | Create user account and initialize organization |
| `/oauth/callback` | Public | Handles OAuth redirect callbacks for Google, Outlook & Magic Links |
| `/apply/:id` | Public | Public job application portal where candidates upload resumes |
| `/dashboard` | Admin | Recruitment metrics, KPI cards, and recent pipeline activity |
| `/jobs` | Admin | Job listings, active statuses, and interview round definitions |
| `/jobs/create` | Admin | Multi-step job posting creation with customizable interview stages |
| `/jobs/:id` | Admin | Job overview and applicant metrics |
| `/jobs/:id/edit` | Admin | Update job description, requirements, and hiring pipeline |
| `/applications` | Admin | Drag-and-drop Kanban board with AI Match scores & candidate evaluation dialog |
| `/interviewers` | Admin | Manage interviewer pool, roles, and weekly availability schedules |
| `/interviews` | All Members | Schedule interviews, view upcoming rounds, sync calendars & submit feedback |
| `/organization` | Admin | Organization settings, workspace branding, and team member management |
| `/profile` | All Members | User details and Google/Outlook calendar connection status |

---

## 💡 Key User Workflows

1. **Candidate Application & AI Screening:**
   - Candidate views the public job page at `/apply/:jobId` and submits their details and resume PDF.
   - Backend uploads the resume to Supabase and queues a job in BullMQ.
   - FastAPI AI worker runs the LangGraph screening flow to evaluate match quality against requirements.
   - The candidate appears on the `/applications` Kanban board with an AI match percentage and detailed qualification breakdown.

2. **Automated Interview Scheduling:**
   - When a candidate advances to the Interview stage, available interviewer slots are matched.
   - Google Meet or Microsoft Teams video links are automatically generated and calendar events are synchronized.
   - Candidates and interviewers receive RFC 5545 `.ics` calendar invites and confirmation emails.

3. **Multi-Tenant Role Control:**
   - Admins have full access to workspace settings, job posting creation, and candidate pipeline decisions.
   - Interviewer members have access to their assigned interviews and feedback submission.
