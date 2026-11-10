from contextlib import asynccontextmanager
from typing import AsyncGenerator
import uvicorn
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import __version__
from app.api.v1.router import api_router
from app.core.config import settings


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncGenerator[None, None]:
    # Startup actions (e.g. database connection, load ML models)
    print(f"Starting {settings.PROJECT_NAME} in {settings.ENVIRONMENT} mode...")
    workers = []
    if getattr(settings, "BULLMQ_WORKER_ENABLED", True):
        from app.graphs.screening.nodes import create_screening_worker

        raw_q = getattr(settings, "BULLMQ_APPLICATIONS_QUEUE", "screening-processing")
        queue_names = [q.strip() for q in raw_q.split(",") if q.strip()]
        for q in queue_names:
            worker = create_screening_worker(queue_name=q)
            workers.append(worker)
            print(f"BullMQ Screening Worker started on queue '{worker.name}'")
    yield
    # Shutdown actions
    for worker in workers:
        print(f"Closing BullMQ Screening Worker on queue '{worker.name}'...")
        await worker.close()
    print(f"Shutting down {settings.PROJECT_NAME}...")


def create_application() -> FastAPI:
    application = FastAPI(
        title=settings.PROJECT_NAME,
        version=__version__,
        openapi_url=f"{settings.API_V1_STR}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
    )

    # Configure CORS middleware
    if settings.CORS_ORIGINS:
        application.add_middleware(
            CORSMiddleware,
            allow_origins=[str(origin) for origin in settings.CORS_ORIGINS],
            allow_credentials=True,
            allow_methods=["*"],
            allow_headers=["*"],
        )

    # Include API Routers
    application.include_router(api_router, prefix=settings.API_V1_STR)

    @application.get("/", tags=["Root"])
    async def root():
        return JSONResponse(
            content={
                "message": f"Welcome to {settings.PROJECT_NAME}",
                "version": __version__,
                "docs": "/docs",
                "redoc": "/redoc",
                "health": f"{settings.API_V1_STR}/health",
            }
        )

    return application


app = create_application()

if __name__ == "__main__":
    uvicorn.run(
        "app.main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.DEBUG,
    )
