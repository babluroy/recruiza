import pytest
from httpx import ASGITransport, AsyncClient
from app.main import app


@pytest.mark.anyio
async def test_root_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/")
    assert response.status_code == 200
    data = response.json()
    assert "version" in data
    assert "docs" in data


@pytest.mark.anyio
async def test_health_check_endpoint():
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/api/v1/health")
    assert response.status_code == 200
    data = response.json()
    assert data["status"] == "ok"
    assert "service" in data


@pytest.mark.anyio
async def test_screening_endpoint():
    payload = {
        "candidate_id": "cand_123",
        "job_id": "job_456",
        "job_title": "Senior Python Developer",
        "job_requirements": ["Python", "FastAPI", "PostgreSQL"],
        "resume_text": "Experienced engineer skilled in Python, FastAPI, Docker, and REST APIs."
    }
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.post("/api/v1/candidates/screen", json=payload)
    assert response.status_code == 200
    data = response.json()
    assert data["candidate_id"] == "cand_123"
    assert "Python" in data["matched_skills"]
    assert "FastAPI" in data["matched_skills"]
    assert "PostgreSQL" in data["missing_skills"]
    assert data["match_score"] == pytest.approx(66.67, 0.1)
    assert data["recommendation"] == "UNDER_REVIEW"
