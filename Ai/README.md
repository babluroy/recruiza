# 🤖 AI HR Recruiter - AI Screening Service (FastAPI + LangGraph)

Production-ready, modular FastAPI service and asynchronous BullMQ worker built for the AI HR Recruiter platform. It powers autonomous resume parsing, candidate scoring, qualification ranking, and interview recommendation via **LangGraph** workflows and LLM reasoning.

---

## 🌟 Key Features

- **Autonomous Resume Screening:** Analyzes PDF and text resumes against job descriptions, technical requirements, and experience criteria.
- **LangGraph Multi-Step Workflow:** Graph-based evaluation pipeline handling resume parsing, skill matching, depth of experience scoring, and recommendation generation.
- **BullMQ Task Queue Worker:** Asynchronous Redis queue processor that automatically picks up incoming candidate applications dispatched by the Backend.
- **Automated Backend Callback:** Automatically posts screening scores, recommendations, and status updates back to the Backend API.
- **Zero-Token Local Testing:** Configurable static mock screening mode (`USE_STATIC_SCREENING=True`) for seamless local development and automated CI testing without OpenAI API costs.
- **Interactive OpenAPI Docs:** Auto-generated Swagger UI and ReDoc documentation.

---

## 📁 Project Structure

```text
Ai/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── endpoints/
│   │       │   ├── health.py               # Health & readiness probes
│   │       │   └── screening.py            # Synchronous screening REST endpoints
│   │       └── router.py                   # Centralized v1 API routing
│   ├── core/
│   │   └── config.py                       # Pydantic BaseSettings & env configuration
│   ├── graphs/
│   │   └── screening/
│   │       ├── graph.py                    # LangGraph workflow definition & compiled graph
│   │       ├── nodes.py                    # Graph nodes, BullMQ worker processor & execution
│   │       └── state.py                    # ScreeningGraphState typed schema
│   ├── schemas/
│   │   ├── health.py                       # Health check response schemas
│   │   └── screening.py                    # Screening request/response Pydantic models
│   ├── services/
│   │   └── screening_service.py            # Core screening & evaluation service logic
│   └── main.py                             # FastAPI application factory & lifespan
├── test-files/                             # Sample candidate resumes for testing
│   └── New Resume.pdf
├── tests/
│   ├── test_api.py                         # Async FastAPI endpoint unit tests
│   └── test_screening_worker.py            # BullMQ worker and LangGraph pipeline tests
├── .env.example                            # Environment variables template
├── .env                                    # Local active environment configuration
├── .gitignore
├── Dockerfile                              # Containerization specification
├── requirements.txt                        # Python dependencies
└── README.md
```

---

## 🚀 Quickstart

### 1. Set Up Virtual Environment

Python 3.12 is recommended:

```bash
# Create virtual environment (if not already created)
python3 -m venv .venv

# Activate the virtual environment
# On macOS / Linux:
source .venv/bin/activate
# On Windows:
.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt
```

### 2. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Ensure Redis is running (default `localhost:6379`) and your `OPENAI_API_KEY` is configured (or set `USE_STATIC_SCREENING=True` for local testing without OpenAI).

### 3. Run the Development Server

Start FastAPI with hot-reloading:

```bash
# Using uvicorn directly
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Or via the Python module
python -m app.main
```

> **Note:** If `BULLMQ_WORKER_ENABLED=True` is set in `.env`, the BullMQ screening worker starts automatically inside the FastAPI lifespan.

### 4. Run the BullMQ Screening Worker (Standalone Mode)

If you prefer running the worker as an independent microservice process (recommended for distributed production setups):

```bash
python -m app.graphs.screening.nodes
```

The worker connects to Redis, listens to the `screening-processing` and `process-screening` queues, and executes the LangGraph screening pipeline on received applications.

---

## 📡 API Endpoints

Once the server is running:
- **Base URL:** [http://localhost:8000](http://localhost:8000)
- **Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc:** [http://localhost:8000/redoc](http://localhost:8000/redoc)

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/v1/health` | Service health status and timestamp |
| `POST` | `/api/v1/screening/screen` | Synchronously screen a single resume against a job |
| `POST` | `/api/v1/screening/bulk-screen` | Synchronously screen multiple candidate resumes in batch |

---

## 🧪 Running Tests

Run the test suite with `pytest`:

```bash
# Run all tests
pytest -v

# Run specific test file
pytest tests/test_api.py -v
pytest tests/test_screening_worker.py -v
```

---

## ⚙️ Environment Variables Reference

| Variable | Default | Description |
|---|---|---|
| `PROJECT_NAME` | `AI HR Recruiter Service` | Display name of the service |
| `API_V1_STR` | `/api/v1` | Base prefix for version 1 API routes |
| `ENVIRONMENT` | `development` | Deployment environment (`development`, `staging`, `production`) |
| `DEBUG` | `True` | Debug flag and hot-reloading |
| `HOST` | `0.0.0.0` | Server bind host address |
| `PORT` | `8000` | Server bind port |
| `CORS_ORIGINS` | `["http://localhost:3000", ...]` | Allowed CORS origins (JSON array or comma-separated) |
| `OPENAI_API_KEY` | - | OpenAI API key for LLM screening (GPT-4o) |
| `USE_STATIC_SCREENING` | `True` (dev) / `False` | When `True`, returns mock evaluations to bypass OpenAI API calls |
| `BULLMQ_HOST` | `localhost` | Redis / BullMQ server host |
| `BULLMQ_PORT` | `6379` | Redis / BullMQ server port |
| `BULLMQ_APPLICATIONS_QUEUE` | `screening-processing,process-screening` | Queue name(s) for candidate screening jobs |
| `BULLMQ_CONCURRENCY` | `5` | Maximum number of concurrent jobs per worker |
| `BULLMQ_WORKER_ENABLED` | `True` | Starts BullMQ worker inside the FastAPI app lifecycle |
| `BACKEND_BASE_URL` | `http://localhost:5001` | Target Backend API URL for posting screening results |
| `INTERNAL_API_KEY` | - | Shared secret key for authenticating with the Backend API |
