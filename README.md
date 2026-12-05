# Recruiza Platform

An autonomous AI-powered recruitment, resume screening, candidate ranking, and interview scheduling platform.

---

## Architecture

The platform runs as a multi-container microservices architecture orchestrated with Docker Compose on a shared bridge network (`ai_hr_network`):

```mermaid
flowchart LR
    User["Browser / Client"] -->|"HTTP :3000"| Frontend["Frontend (Nginx + React SPA)<br/>ai-hr-recruiter-frontend:1.0.0"]
    Frontend -->|"/api/* reverse proxy"| Backend["Backend API (Node.js 22 / Express / Drizzle)<br/>ai-hr-recruiter-backend:1.0.0<br/>:5001"]

    Backend <-->|"SQL :5432"| Postgres["PostgreSQL 16<br/>ai_hr_postgres"]
    Backend -->|"Enqueue screening jobs"| Redis["Redis 7 (BullMQ)<br/>ai_hr_redis :6379"]

    Redis -->|"Consume jobs"| AI["AI Service (Python 3.12 / FastAPI / LangGraph)<br/>ai-hr-recruiter-ai:1.0.0<br/>:8000"]
    AI -->|"POST /api/job-applications/:id/ai-screening-result<br/>(x-internal-api-key)"| Backend

    Backend -.->|"Resume Storage (optional)"| Supabase["Supabase Storage"]
    Backend -.->|"OAuth / Email (optional)"| External["Google / Outlook / SMTP"]
    AI -.->|"LLM Evaluation (optional)"| OpenAI["OpenAI API"]
```


## UI Preview

### Candidate Pipeline & ATS
Autonomous resume evaluation, AI fit scoring, stage progression, and interview round tracking across Board and List views.

![Candidate Pipeline & ATS](docs/screenshots/candidate-pipeline-ats.png)

### Job Postings
Manage open roles, interview round pipelines, criteria, deadlines, and direct public apply links.

![Job Postings](docs/screenshots/job-postings.png)

---


### Services & Images

| Service | Container Name | Image Tag | Port | Tech Stack & Responsibility |
|---|---|---|---|---|
| **Frontend** | `ai_hr_frontend` | `ai-hr-recruiter-frontend:1.0.0` | `3000` | React 18, Vite, TypeScript, TailwindCSS served via Nginx (proxies `/api/` to `backend:5001`) |
| **Backend** | `ai_hr_backend` | `ai-hr-recruiter-backend:1.0.0` | `5001` | Node.js 22, Express, TypeScript, Drizzle ORM, BullMQ producer, Bull Board (`/admin/queues`) |
| **AI Service** | `ai_hr_ai_service` | `ai-hr-recruiter-ai:1.0.0` | `8000` | Python 3.12, FastAPI, BullMQ worker, LangGraph screening pipeline |
| **PostgreSQL** | `ai_hr_postgres` | `postgres:16-alpine` | `5432` | Primary database (`users`, `orgs`, `org_members`, `job_posts`, `job_applications`, `interviews`) |
| **Redis** | `ai_hr_redis` | `redis:7-alpine` | `6379` | Message broker & job queue (`screening-processing`, `process-screening`) |

### AI Screening Pipeline (`Ai/`)
When a candidate applies, the Backend enqueues a job in Redis. The AI Service's BullMQ worker picks it up and executes a 3-stage LangGraph workflow:
1. **`extractRequirements`** — Normalizes job requirements, required skills, experience, and salary/notice criteria.
2. **`parseResume`** — Downloads and extracts text from the candidate's PDF resume (`pypdf`).
3. **`evaluateCandidate`** — Scores and summarizes candidate fit (using OpenAI when `USE_STATIC_SCREENING=False`, or deterministic static scoring when `True`) and posts the result back to the Backend webhook.

---

## Project Structure

```text
Development/
├── Frontend/              # React + Vite SPA & Nginx Dockerfile
├── Backend/               # Express + Drizzle ORM API & Node 22 Dockerfile
├── Ai/                    # FastAPI + LangGraph worker & Python 3.12 Dockerfile
├── docker-compose.yml     # Multi-container stack orchestration
├── .env.example           # Root environment template (copy to .env)
└── .dockerignore          # Excludes local .env files and artifacts from images
```

---

## Getting Started with Docker

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) & Docker Compose v2 installed and running.

### 1. Configure Environment Variables
Copy the root template `.env.example` to `.env`:

```bash
cp .env.example .env
```

Update `.env` with your keys as needed (`JWT_SECRET`, `INTERNAL_API_KEY`, `OPENAI_API_KEY`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, Google/Outlook OAuth, SMTP).

> **Note:** `.env` is ignored by both `.gitignore` and `.dockerignore`. Secrets are injected into containers at runtime and are never baked into Docker images. If a value contains spaces or special characters (like `SMTP_FROM`), wrap the entire value in double quotes: `SMTP_FROM="Recruiza <you@example.com>"`.

### 2. Build & Start All Containers
Build the images and start the entire stack in detached mode:

```bash
docker compose up -d --build
```

*(On first boot, `ai_hr_backend` automatically pushes the Drizzle PostgreSQL schema via `Backend/docker-entrypoint.sh`.)*

### 3. Verify Running Services

```bash
docker compose ps
```

### 4. Access the Applications

| Endpoint | URL | Notes |
|---|---|---|
| **Frontend App** | [http://localhost:3000](http://localhost:3000) | Main web UI |
| **Backend API** | [http://localhost:5001/api](http://localhost:5001/api) | Health check: `/api/health` |
| **Bull Board Dashboard** | [http://localhost:5001/admin/queues](http://localhost:5001/admin/queues) | Uses `BULL_BOARD_USERNAME` / `BULL_BOARD_PASSWORD` |
| **AI Service Swagger Docs** | [http://localhost:8000/docs](http://localhost:8000/docs) | Interactive OpenAPI UI |
| **AI Service Health** | [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health) | FastAPI health endpoint |

---

## Docker Command Reference

### Build Images
```bash
# Build all service images (ai-hr-recruiter-backend:1.0.0, ai-hr-recruiter-ai:1.0.0, ai-hr-recruiter-frontend:1.0.0)
docker compose build

# Build without cache
docker compose build --no-cache

# Build a single service
docker compose build backend
docker compose build ai
docker compose build frontend
```

### Start, Stop & Restart
```bash
# Create and start all containers in the background
docker compose up -d

# Rebuild and recreate a specific service after code changes
docker compose up -d --build backend

# Stop running containers (preserves containers and database volumes)
docker compose stop

# Start previously created containers
docker compose start

# Restart a specific service
docker compose restart ai

# Stop and remove containers & network (keeps database/redis volumes)
docker compose down

# Stop and remove containers, network, AND database/redis volumes (fresh reset)
docker compose down -v
```

### Logs & Debugging
```bash
# Stream logs from all services
docker compose logs -f

# Stream logs from specific services
docker compose logs -f backend
docker compose logs -f ai
docker compose logs -f frontend

# Open a shell inside a running container
docker compose exec backend sh
docker compose exec ai bash
```

---

## Troubleshooting

- **Port `6379` already allocated (Redis):** Another Redis instance or container is already using port `6379` on your machine. Either stop that container (`docker ps --filter "publish=6379"`) or set `REDIS_PORT=6380` in your root `.env` (containers still talk internally over `redis:6379`).
- **`no container found for project "development"` when clicking Start in Docker Desktop:** Run `docker compose up -d` once from the terminal to create the containers first; `docker compose start` only starts existing containers.
