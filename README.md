# AI HR Recruiter Platform

An autonomous AI-powered recruitment, resume screening, candidate ranking, and interview scheduling platform.

---

## Architecture Overview

The system consists of the following services:

| Service | Port | Description |
|---|---|---|
| **Frontend** | `3000` | React (Vite, TypeScript, TailwindCSS) SPA with Nginx reverse proxy |
| **Backend** | `5001` | Express REST API (TypeScript, Drizzle ORM, BullMQ) |
| **Ai Service** | `8000` | FastAPI (Python 3.12, LangGraph) screening engine & BullMQ worker |
| **PostgreSQL** | `5432` | Relational database (users, orgs, jobs, applications, interviews) |
| **Redis** | `6379` | In-memory message broker & task queue for BullMQ |

---

## Getting Started with Docker Compose

### Prerequisites
- [Docker](https://docs.docker.com/get-docker/) installed and running.

### 1. Environment Configuration
Copy the template `.env.example` file to `.env`:

```bash
cp .env.example .env
```

Adjust any environment variables if needed (e.g., `OPENAI_API_KEY`, Google/Outlook OAuth credentials, SMTP settings).

### 2. Start All Services

```bash
docker compose up -d --build
```

### 3. Verify Service Status

```bash
docker compose ps
```

### 4. Access the Applications

- **Frontend Application:** [http://localhost:3000](http://localhost:3000)
- **Backend API:** [http://localhost:5001/api](http://localhost:5001/api)
- **Bull Board Queue Dashboard:** [http://localhost:5001/admin/queues](http://localhost:5001/admin/queues) *(Default credentials: `admin` / `admin123`)*
- **AI Service Swagger Docs:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **AI Service Health Check:** [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

---

## Useful Docker Commands

### View Logs
```bash
# All services
docker compose logs -f

# Specific service
docker compose logs -f backend
docker compose logs -f ai
docker compose logs -f frontend
```

### Stop Services
```bash
docker compose down
```

### Stop and Wipe Volumes (Fresh Start)
```bash
docker compose down -v
```
