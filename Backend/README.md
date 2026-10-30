# 🚀 AI HR Recruiter Agent - Backend Service

A high-performance Node.js backend built with **TypeScript**, **Express**, **Drizzle ORM**, **PostgreSQL**, **JWT Authentication**, and **OAuth 2.0 (Google & Outlook / Microsoft)**.

---

## 🛠️ Tech Stack & Architecture

- **Runtime**: Node.js & Express.js
- **Language**: TypeScript
- **Database & ORM**: PostgreSQL & Drizzle ORM (`drizzle-kit`)
- **Authentication**: 
  - 🔑 Email & Password Signup/Login (`bcryptjs` hashing)
  - 🔵 Google / Gmail OAuth 2.0
  - 🟠 Outlook / Microsoft OAuth 2.0 & Graph API
  - ✉️ Email ID Passwordless (Magic Link)
  - 🛡️ JWT Tokens & Protected Middleware (`jsonwebtoken`)
- **Validation**: Zod
- **Security & Logging**: Helmet, CORS, Morgan

---

## 📁 Directory Structure

```text
Backend/
├── drizzle/                # Generated SQL migration files
├── src/
│   ├── config/             # Environment variable configuration
│   │   └── env.ts
│   ├── controllers/        # Route request/response controllers
│   │   ├── auth/           # Authentication controllers (Google, Outlook, Email/Password, Email ID)
│   │   │   └── index.ts
│   │   ├── candidate.controller.ts
│   │   └── health.controller.ts
│   ├── db_schemas/         # Drizzle ORM PostgreSQL schemas
│   │   ├── auth/           # Users & Magic Tokens table schemas
│   │   │   └── index.ts
│   │   └── index.ts        # Database connection & schema export
│   ├── middlewares/        # Custom Express middlewares
│   │   ├── auth.middleware.ts     # JWT Token verification middleware
│   │   ├── error.middleware.ts    # Global error handler
│   │   └── notFound.middleware.ts # 404 route handler
│   ├── routes/             # API routes
│   │   ├── auth.routes.ts   # /api/auth routes
│   │   ├── candidate.routes.ts
│   │   ├── health.routes.ts
│   │   └── index.ts        # Central API router
│   ├── services/           # Business & Auth logic layer
│   │   ├── auth.service.ts  # Password registration/login & OAuth user upserts
│   │   ├── candidate.service.ts
│   │   └── oauth.service.ts # Google, Outlook Graph API, & Magic Link services
│   ├── types/              # TypeScript definitions & ambient extensions
│   │   ├── express.d.ts    # Extended Express Request user payload
│   │   └── index.ts        # Interfaces & types
│   ├── utils/              # Helper utilities
│   │   ├── jwt.ts          # JWT sign & verify utilities
│   │   └── responseHandler.ts # Standardized API response formatters
│   ├── app.ts              # Express App setup & middleware assembly
│   └── server.ts           # HTTP Server entry point
├── .env                    # Active environment configuration
├── .env.example            # Environment template
├── drizzle.config.ts       # Drizzle Kit migration configuration
├── nodemon.json            # Development server configuration
├── package.json            # Node project metadata & scripts
└── tsconfig.json           # TypeScript compiler configuration
```

---

## ⚡ CLI Commands Reference

### 1. Installation & Environment
```bash
# Install all npm dependencies
npm install

# Copy environment template to .env
cp .env.example .env
```

### 2. Development & Server Running
```bash
# Start development server with live reloads (Nodemon + ts-node)
npm run dev

# Build TypeScript to Javascript (dist/)
npm run build

# Start production server from compiled dist/
npm start
```

### 3. Database & Migrations (Drizzle ORM)
```bash
# 1. Instant Schema Push (Recommended for Local Development)
# Directly syncs TypeScript schemas in src/db_schemas/ with PostgreSQL
npm run db:push

# 2. Generate SQL Migration Files (Best for Production/Staging)
# Creates a new .sql migration file in ./drizzle folder based on schema changes
npm run db:generate

# 3. Execute SQL Migrations
# Runs pending SQL migration files against the PostgreSQL database
npm run db:migrate
```

---

## 🔑 Authentication API Reference

All API routes are prefixed with `/api`.

### 1. Email & Password Authentication
| Method | Endpoint | Description | Body / Parameters |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Register with Email & Password | `{ "email": "user@example.com", "password": "password123", "name": "John Doe" }` |
| `POST` | `/api/auth/login` | Login with Email & Password | `{ "email": "user@example.com", "password": "password123" }` |

### 2. Google / Gmail OAuth 2.0
| Method | Endpoint | Description | Details |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/google/url` | Get Google Authorization URL | Returns redirect URL for browser Google Login screen |
| `GET` | `/api/auth/google/callback` | Google OAuth Callback | OAuth 2.0 redirect code exchange handler |
| `POST` | `/api/auth/google` | Direct Google Token Auth | Body: `{ "idToken": "google_id_token" }` or `{ "accessToken": "google_access_token" }` |

### 3. Outlook / Microsoft OAuth 2.0
| Method | Endpoint | Description | Details |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/outlook/url` | Get Outlook Authorization URL | Returns redirect URL for Microsoft login |
| `GET` | `/api/auth/outlook/callback` | Outlook OAuth Callback | Microsoft Graph OAuth callback handler |
| `POST` | `/api/auth/outlook` | Direct Outlook Token Auth | Body: `{ "accessToken": "microsoft_graph_access_token" }` |

### 4. Email ID Passwordless Auth (Magic Link)
| Method | Endpoint | Description | Body / Parameters |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/email-id/send` | Request Email ID OAuth token | `{ "email": "user@example.com" }` |
| `POST` | `/api/auth/email-id/verify` | Verify token & sign in / register | `{ "email": "user@example.com", "token": "magic_token" }` |

### 5. Protected User Profile & Health
| Method | Endpoint | Description | Headers |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/auth/me` | Fetch authenticated user profile | `Authorization: Bearer <jwt_token>` |
| `GET` | `/api/health` | Service health status | None |
| `GET` | `/` | Root API welcome message | None |

### BULL BOARD 
http://localhost:5001/admin/queues/queue/screening-processing/1
---

## ⚙️ Environment Variables (`.env`)

```env
PORT=5001
NODE_ENV=development
CORS_ORIGIN=*
DATABASE_URL=postgresql://babluroy@localhost:5432/ai_hr_recruiter

# JWT Credentials
JWT_SECRET=your_super_secret_jwt_key
JWT_EXPIRES_IN=7d
FRONTEND_URL=http://localhost:3000

# Google OAuth Credentials
GOOGLE_CLIENT_ID=your_google_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REDIRECT_URI=http://localhost:5001/api/auth/google/callback

# Outlook / Microsoft OAuth Credentials
OUTLOOK_CLIENT_ID=your_microsoft_application_client_id_guid
OUTLOOK_CLIENT_SECRET=your_microsoft_client_secret_value
OUTLOOK_REDIRECT_URI=http://localhost:5001/api/auth/outlook/callback
OUTLOOK_TENANT_ID=common
```