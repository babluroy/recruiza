# AI HR Recruiter - AI Service (FastAPI)

Production-ready, modular FastAPI service built for the AI HR Recruiter platform.

---

## 📁 Project Structure

```text
Ai/
├── app/
│   ├── api/
│   │   └── v1/
│   │       ├── endpoints/
│   │       │   ├── health.py         # Service health & readiness checks
│   │       │   └── screening.py      # Candidate screening & resume analysis
│   │       └── router.py             # Centralized v1 API routing
│   ├── core/
│   │   └── config.py                 # Pydantic BaseSettings & environment configs
│   ├── schemas/
│   │   ├── health.py                 # Health response schemas
│   │   └── screening.py              # Screening request/response Pydantic models
│   ├── services/
│   │   └── screening_service.py      # Core recruitment & screening logic
│   └── main.py                       # FastAPI application factory & lifespan
├── tests/
│   └── test_api.py                   # Async endpoint unit & integration tests
├── .env.example                      # Environment template
├── .env                              # Local environment configurations
├── .gitignore
├── requirements.txt                  # Python dependencies
└── README.md
```

---

## 🚀 Quickstart

### 1. Activate the Virtual Environment

A dedicated Python 3.12 virtual environment has been set up at `.venv`:

```bash
# On macOS / Linux
source .venv/bin/activate
```

*(If you ever need to recreate it: `python3 -m venv .venv && source .venv/bin/activate && pip install -r requirements.txt`)*

### 2. Run the Development Server

You can run the server directly or using `uvicorn`:

```bash
# Using uvicorn with auto-reload
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000

# Or run the main script directly
python -m app.main
```

### 3. Run the BullMQ Screening Worker

To consume applications from the BullMQ queue and execute the LangGraph screening nodes:

```bash
# Run the dedicated worker process
python -m app.worker

# Or run the screening module directly
python -m app.graphs.screening.nodes
```

*Note: You can also set `BULLMQ_WORKER_ENABLED=True` in `.env` to run the worker embedded inside the FastAPI lifespan.*

The service will be available at:
- **Base URL:** [http://localhost:8000](http://localhost:8000)
- **Interactive Swagger UI:** [http://localhost:8000/docs](http://localhost:8000/docs)
- **ReDoc API Documentation:** [http://localhost:8000/redoc](http://localhost:8000/redoc)
- **Health Check:** [http://localhost:8000/api/v1/health](http://localhost:8000/api/v1/health)

---

## 🧪 Running Tests

Async test suite is configured with `pytest` and `httpx`:

```bash
pytest -v
```

---

## ⚙️ Environment Variables

Configure your settings in `.env`:

| Variable | Default | Description |
|---|---|---|
| `PROJECT_NAME` | `AI HR Recruiter Service` | Display name of the service |
| `API_V1_STR` | `/api/v1` | Base prefix for version 1 routes |
| `ENVIRONMENT` | `development` | Deployment environment |
| `DEBUG` | `True` | Debug mode & reload flag |
| `HOST` | `0.0.0.0` | Server bind host |
| `PORT` | `8000` | Server bind port |
| `CORS_ORIGINS` | `["http://localhost:3000", ...]` | Allowed CORS origins (JSON array or comma-separated) |
| `BULLMQ_HOST` | `localhost` | Redis / BullMQ host |
| `BULLMQ_PORT` | `6379` | Redis / BullMQ port |
| `BULLMQ_APPLICATIONS_QUEUE` | `applications` | Queue name for candidate applications |
| `BULLMQ_CONCURRENCY` | `5` | Maximum concurrent jobs handled by the worker |
| `BULLMQ_WORKER_ENABLED` | `False` | Whether to automatically start BullMQ worker in FastAPI lifespan |

