# 🚀 AI HR Recruiter Agent - Frontend Application

A modern, high-performance web dashboard built with **React 18**, **TypeScript**, **Tailwind CSS**, and **shadcn/ui** design patterns, connected to the Express + Drizzle PostgreSQL backend.

---

## 🛠️ Tech Stack & Architecture

- **Framework**: Vite + React 18 + TypeScript
- **Styling**: Tailwind CSS + CSS Variables (`hsl(...)`) + `tailwindcss-animate`
- **UI Components**: shadcn/ui (Radix UI primitives + Lucide React icons)
- **Data Fetching & Cache**: TanStack Query (React Query v5)
- **Client State**: Zustand (Multi-tenant Org selection & JWT Auth session)
- **HTTP Client**: Axios with automatic JWT `Bearer` token & `X-Org-Id` tenant header injection
- **Routing**: React Router DOM v6 with Protected Layout Guards

---

## 📁 Directory Structure

```text
Frontend/
├── src/
│   ├── api/                   # API client layer mapped to backend endpoints
│   │   ├── auth.api.ts        # Login, register, Google/Outlook OAuth, magic links
│   │   ├── org.api.ts         # Orgs and org members management
│   │   ├── jobPost.api.ts     # Job postings CRUD & round definitions
│   │   ├── application.api.ts # Candidates, AI screening scores, ATS decisions
│   │   ├── interviewer.api.ts # Technical interviewers & availability windows
│   │   └── interview.api.ts   # Scheduled interviews, calendar sync & feedback
│   ├── components/
│   │   ├── layouts/
│   │   │   ├── AppLayout.tsx  # Dashboard layout (Sidebar + Header + Outlet)
│   │   │   └── AuthLayout.tsx # Centered auth card layout
│   │   ├── shared/
│   │   │   ├── Navbar.tsx     # Top navigation with OrgSwitcher & user avatar
│   │   │   ├── Sidebar.tsx    # Left navigation panel with active badge indicators
│   │   │   ├── OrgSwitcher.tsx# Multi-tenant workspace switcher & creator
│   │   │   └── StatusBadge.tsx# Color-coded badges for candidate & job statuses
│   │   └── ui/                # Core shadcn/ui components (button, card, dialog, input, etc.)
│   ├── lib/
│   │   ├── axios.ts           # Interceptors for auth & X-Org-Id headers
│   │   └── utils.ts           # clsx + twMerge cn() helper
│   ├── pages/
│   │   ├── auth/              # LoginPage & RegisterPage
│   │   ├── dashboard/         # Dashboard KPI cards & recent candidate activity
│   │   ├── jobs/              # Job Postings management & interview round configurator
│   │   ├── applications/      # ATS Candidate Pipeline (Kanban & AI Match score)
│   │   ├── interviewers/      # Interviewer roster & weekly availability slots
│   │   ├── interviews/        # Scheduled interviews, calendar sync & feedback
│   │   └── organization/      # Workspace team members & role management
│   ├── store/
│   │   ├── authStore.ts       # User profile, JWT token, and session storage
│   │   └── orgStore.ts        # Active organization selection state
│   ├── types/
│   │   └── index.ts           # TypeScript interfaces matching backend models
│   ├── App.tsx                # Central Router & QueryClient provider
│   └── main.tsx               # App entry point
├── .env                       # Active environment config (VITE_API_URL)
└── vite.config.ts             # Vite configuration with @ path aliases
```

---

## ⚡ Getting Started

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment
Create or edit `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Start Development Server
```bash
npm run dev
```
The app will be available at [http://localhost:3000](http://localhost:3000).

### 4. Build for Production
```bash
npm run build
npm run preview
```
