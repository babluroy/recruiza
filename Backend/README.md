# 🚀 AI HR Recruiter Agent - Backend Service

A high-performance Node.js backend built with **TypeScript**, **Express**, **Drizzle ORM**, **PostgreSQL**, **BullMQ & Redis**, **Supabase Storage**, **JWT Authentication**, **OAuth 2.0 (Google & Outlook / Microsoft)**, and **Calendar Integrations (Google Meet & Microsoft Teams)**.

---

## 🛠️ Tech Stack & Architecture

- **Runtime & Framework**: Node.js & Express.js
- **Language**: TypeScript
- **Database & ORM**: PostgreSQL & Drizzle ORM (`drizzle-kit`)
- **Queue & Background Jobs**: BullMQ & Redis (screening dispatch, background interview processing)
- **Queue Management Dashboard**: Bull Board (`/admin/queues` with Basic Auth & JWT protection)
- **Object Storage**: Supabase Storage (candidate resumes and document uploads)
- **Authentication & Security**:
  - 🔑 Email & Password Signup/Login (`bcryptjs`)
  - 🔵 Google OAuth 2.0
  - 🟠 Outlook / Microsoft Graph OAuth 2.0
  - ✉️ Passwordless Magic Link Authentication
  - 🛡️ JWT Tokens & Protected Middleware (`jsonwebtoken`)
  - 🔒 Multi-Tenant Organization Isolation (`X-Org-Id` header enforcement)
- **Calendar & Video Meetings**:
  - RFC 5545 standard iCalendar (`.ics`) downloadable invites and MIME email attachments
  - 1-Click web calendar links for Google Calendar, Outlook Live, and Office 365
  - Automated calendar synchronization, meeting links (Google Meet, Jitsi), and auto-cancellation
- **Email Service**: Nodemailer (Gmail / Custom SMTP) and Resend API
- **Validation**: Zod schema validation
- **Security & Logging**: Helmet, CORS, Morgan

---

## 📁 Directory Structure

```text
Backend/
├── drizzle/                     # Generated SQL migration files
├── src/
│   ├── config/                  # Environment variable configuration (Zod validated)
│   │   └── env.ts
│   ├── controllers/             # Route request/response controllers
│   │   ├── auth/                # Google, Outlook, Email/Password, Magic Link controllers
│   │   ├── calendar/            # Google & Outlook calendar sync controllers
│   │   ├── interviewers/        # Interviewer roster & availability controllers
│   │   ├── interviews/          # Interview scheduling & feedback controllers
│   │   ├── jobApplications/     # Candidate applications, resume upload & AI screening callback
│   │   ├── jobPosts/            # Job posts CRUD & interview round stages
│   │   ├── orgMembers/          # Organization member invites & role management
│   │   ├── orgs/                # Multi-tenant workspace organizations
│   │   ├── profile/             # User profile controllers
│   │   └── health.controller.ts # Health check controller
│   ├── db_schemas/              # Drizzle ORM PostgreSQL schemas
│   │   ├── auth/                # Users & Magic Tokens schemas
│   │   ├── interviewers/        # Interviewers & availability schedules
│   │   ├── interviews/          # Scheduled interviews & interview feedback
│   │   ├── job-applications/    # Candidate applications, screening scores, stage history
│   │   ├── job-posts/           # Job postings & round stage definitions
│   │   ├── org-members/         # Organization membership & roles
│   │   ├── orgs/                # Organizations
│   │   ├── profile/             # User profiles
│   │   └── index.ts             # Schema aggregations & database client export
│   ├── middlewares/             # Express middlewares
│   │   ├── auth.middleware.ts   # JWT verification & tenant context
│   │   ├── error.middleware.ts  # Global error handler
│   │   └── notFound.middleware.ts # 404 route handler
│   ├── routes/                  # API route definitions
│   │   ├── auth.routes.ts       # /api/auth
│   │   ├── calendar.routes.ts   # /api/calendar
│   │   ├── health.routes.ts     # /api/health
│   │   ├── interviewer.routes.ts# /api/interviewers
│   │   ├── interview.routes.ts  # /api/interviews
│   │   ├── jobApplication.routes.ts # /api/job-applications
│   │   ├── jobPost.routes.ts    # /api/job-posts
│   │   ├── org.routes.ts        # /api/orgs
│   │   ├── orgMember.routes.ts  # /api/org-members
│   │   ├── profile.routes.ts    # /api/profiles
│   │   ├── applicationInterviewRound.routes.ts # /api/application-interview-rounds
│   │   └── index.ts             # Central API router assembly
│   ├── services/                # Business logic layer
│   │   ├── auth.service.ts      # Authentication & OAuth user upserts
│   │   ├── calendar.service.ts  # Google Meet, MS Teams & .ics calendar sync
│   │   ├── email.service.ts     # SMTP / Resend transactional emails
│   │   ├── interviewer.service.ts # Interviewer roster & slot calculations
│   │   ├── interviewScheduling.service.ts # Auto-scheduling algorithms
│   │   ├── jobApplication.service.ts # Applications, screening queue dispatch & callbacks
│   │   ├── jobPost.service.ts   # Job posts & hiring pipeline configs
│   │   ├── oauth.service.ts     # OAuth tokens & profile exchange
│   │   ├── org.service.ts       # Workspace management
│   │   ├── orgMember.service.ts # Team access management
│   │   ├── profile.service.ts   # User profile management
│   │   └── storage.service.ts   # Supabase Storage client
│   ├── types/                   # TypeScript interfaces & Express typings
│   │   ├── express.d.ts         # User payload on Express Request
│   │   └── index.ts
│   ├── utils/                   # Helpers (JWT sign/verify, response formatters)
│   ├── app.ts                   # Express app setup, Bull Board mounting & middleware
│   └── server.ts                # HTTP server initialization
├── .env.example                 # Environment template
├── .env                         # Active local environment
├── drizzle.config.ts            # Drizzle Kit migration configuration
├── nodemon.json                 # Dev server live-reload config
├── package.json
└── tsconfig.json
```

---

## ⚡ CLI Commands Reference

### 1. Installation & Setup
```bash
# Install npm dependencies
npm install

# Copy environment template
cp .env.example .env
```

### 2. Development & Production
```bash
# Start development server with live reload (Nodemon + ts-node)
npm run dev

# Build TypeScript to Javascript (dist/)
npm run build

# Start production server from dist/
npm start
```

### 3. Database & Migrations (Drizzle ORM)
```bash
# Push schema changes directly to PostgreSQL (Best for rapid local dev)
npm run db:push

# Generate SQL migration files in ./drizzle folder
npm run db:generate

# Execute pending SQL migrations against the database
npm run db:migrate
```

---

## 🔑 Comprehensive API Reference

All application endpoints are prefixed with `/api`. Multi-tenant endpoints require the `X-Org-Id: <org_id>` header.

### 1. Authentication (`/api/auth`)
| Method | Endpoint | Description | Auth / Parameters |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register with Email & Password | Body: `{ email, password, name }` |
| `POST` | `/api/auth/login` | Login with Email & Password | Body: `{ email, password }` |
| `GET` | `/api/auth/me` | Fetch currently authenticated user | `Bearer <token>` |
| `GET` | `/api/auth/google/url` | Get Google OAuth authorization URL | Public |
| `GET` | `/api/auth/google/callback`| Google OAuth callback handler | Query: `?code=...` |
| `POST` | `/api/auth/google` | Direct Google token exchange | Body: `{ idToken }` or `{ accessToken }` |
| `GET` | `/api/auth/outlook/url` | Get Microsoft Outlook OAuth URL | Public |
| `GET` | `/api/auth/outlook/callback`| Outlook OAuth callback handler | Query: `?code=...` |
| `POST` | `/api/auth/outlook` | Direct Outlook token exchange | Body: `{ accessToken }` |
| `POST` | `/api/auth/email-id/send` | Send passwordless magic link | Body: `{ email }` |
| `POST` | `/api/auth/email-id/verify`| Verify magic link token | Body: `{ email, token }` |

### 2. Organizations & Members (`/api/orgs` & `/api/org-members`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/orgs` | List organizations the user belongs to | `Bearer <token>` |
| `POST` | `/api/orgs` | Create a new organization workspace | `Bearer <token>` |
| `GET` | `/api/orgs/:id` | Get organization details | `Bearer <token>` |
| `PUT` | `/api/orgs/:id` | Update organization details | `Bearer <token>` |
| `GET` | `/api/org-members` | List members of current organization | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/org-members` | Invite new member to organization | `Bearer <token>` + `X-Org-Id` |
| `PATCH` | `/api/org-members/:id`| Update member role (admin / member) | `Bearer <token>` + `X-Org-Id` |
| `DELETE`| `/api/org-members/:id`| Remove member from organization | `Bearer <token>` + `X-Org-Id` |

### 3. Job Posts (`/api/job-posts`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/job-posts` | List jobs for active organization | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/job-posts` | Create a new job post with interview rounds | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/job-posts/:id` | Get job post details & configured rounds | Public / `Bearer <token>` |
| `PUT` | `/api/job-posts/:id` | Update job details and requirements | `Bearer <token>` + `X-Org-Id` |
| `DELETE`| `/api/job-posts/:id`| Delete job post | `Bearer <token>` + `X-Org-Id` |

### 4. Job Applications & AI Screening (`/api/job-applications`)
| Method | Endpoint | Description | Auth / Headers |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/job-applications` | List applications (filterable by job / status) | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/job-applications` | Submit application with resume (`multipart/form-data`) | Public |
| `GET` | `/api/job-applications/:id` | Get application details & AI match score | `Bearer <token>` |
| `PATCH`| `/api/job-applications/:id/status` | Update candidate stage (Applied, Screening, Interview, etc.) | `Bearer <token>` |
| `POST` | `/api/job-applications/:id/screen` | Manually dispatch application to AI screening queue | `Bearer <token>` |
| `POST` | `/api/job-applications/:id/ai-screening-result` | Callback from AI worker with scores and recommendations | `X-Internal-Api-Key` or `Bearer <token>` |

### 5. Interviewers & Availability (`/api/interviewers`)
| Method | Endpoint | Description | Auth |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/interviewers` | List interviewer roster and active calendar statuses | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/interviewers` | Add interviewer to organization | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/interviewers/:id` | Get interviewer profile & weekly availability windows | `Bearer <token>` |
| `PUT` | `/api/interviewers/:id` | Update interviewer info or availability matrix | `Bearer <token>` + `X-Org-Id` |
| `DELETE`| `/api/interviewers/:id`| Remove interviewer from roster | `Bearer <token>` + `X-Org-Id` |

### 6. Interviews & Auto-Scheduling (`/api/interviews`)
| Method | Endpoint | Description | Auth / Headers |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/interviews` | List scheduled interviews for organization | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/interviews/:id` | Get interview details, meeting link, and notes | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/interviews/:id/cancel` | Cancel interview and update status | `Bearer <token>` + `X-Org-Id` |
| `DELETE`| `/api/interviews/:id` | Cancel interview | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/interviews/:id/sync-calendar` | Synchronize interview and generate meeting links | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/interviews/:id/calendar-links` | Retrieve 1-click Google & Outlook web URLs | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/interviews/:id/export.ics` | Download standard RFC 5545 `.ics` file | Public |
| `DELETE`| `/api/interviews/:id/calendar` | Cancel calendar event status | `Bearer <token>` + `X-Org-Id` |
| `POST` | `/api/interviews/:id/feedback` | Submit interviewer score & evaluation notes | `Bearer <token>` or signed token |

### 7. Calendar Integration & Invites (`/api/calendar`)
| Method | Endpoint | Description | Auth / Headers |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/calendar/sync/:interviewId` | Synchronize interview meeting link and generate iCalendar (.ics) event data | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/calendar/links/:interviewId` | Retrieve 1-click web links (Google Calendar, Outlook Live, Office 365) and meeting link | `Bearer <token>` + `X-Org-Id` |
| `GET` | `/api/calendar/export/:interviewId.ics` | Download standard RFC 5545 `.ics` file (also supports `/export/:interviewId`) | Public |
| `DELETE`| `/api/calendar/events/:interviewId` | Cancel calendar event status for the specified interview | `Bearer <token>` + `X-Org-Id` |

### 8. Bull Board Queue Dashboard (`/admin/queues`)
Protected monitoring dashboard for BullMQ queues (`screening-processing`, `process-screening`):
- **URL:** [http://localhost:5001/admin/queues](http://localhost:5001/admin/queues)
- **Authentication:**
  - HTTP Basic Auth using `BULL_BOARD_USERNAME` & `BULL_BOARD_PASSWORD` (Default: `admin` / `admin123`)
  - Or pass JWT token: `Authorization: Bearer <jwt_token>` or `?token=<jwt_token>`
  - Or pass service key: `X-Internal-Api-Key: <key>` or `?apiKey=<key>`

---

## ⚙️ Environment Variables Reference (`.env`)

```env
# Server
PORT=5001
NODE_ENV=development
CORS_ORIGIN=*

# PostgreSQL Database
DATABASE_URL=postgresql://postgres:password@localhost:5432/mydb

# JWT Authentication
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000

# Google OAuth (Authentication & Calendar)
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5001/api/auth/google/callback

# Outlook / Microsoft OAuth (Authentication & Graph API)
OUTLOOK_CLIENT_ID=your_microsoft_application_client_id_guid
OUTLOOK_CLIENT_SECRET=your_microsoft_client_secret_value
OUTLOOK_REDIRECT_URI=http://localhost:5001/api/auth/outlook/callback
OUTLOOK_TENANT_ID=common

# Supabase Storage (Resume PDF uploads)
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key

# Internal Service Auth (AI Worker -> Backend communication)
INTERNAL_API_KEY=your-internal-service-api-key

# Redis Configuration (BullMQ Message Broker)
REDIS_HOST=localhost
REDIS_PORT=6379

# Email Service (SMTP Nodemailer or Resend)
RESEND_API_KEY=
SMTP_HOST=smtp.gmail.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your_email@gmail.com
SMTP_PASS=your_16_character_google_app_password
SMTP_FROM="AI HR Recruiter" <your_email@gmail.com>

# Bull Board Dashboard Security
BULL_BOARD_USERNAME=admin
BULL_BOARD_PASSWORD=your_secure_bull_board_password
```
