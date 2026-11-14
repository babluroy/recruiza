from unittest.mock import AsyncMock, MagicMock, patch
import pytest

from app.graphs.screening.nodes import (
    create_screening_worker,
    evaluateCandidate,
    extractRequirements,
    is_local_env,
    normalize_application_data,
    process_resume,
)


def test_normalize_application_data_nested():
    data = {
        "recruiter": {
            "jobTitle": "Backend Engineer",
            "jobDescription": "Build Python & Redis services",
            "skills": "Python, Redis",
            "minExperienceYears": 3,
            "noticePeriod": "30 days",
            "salaryRange": "80k-100k",
            "location": "Remote",
        },
        "candidate": {
            "resumeUrl": "https://example.com/resume.pdf",
            "resumeText": "Experienced python developer with redis expertise.",
            "skills": ["Python", "FastAPI"],
            "experienceYears": 4.5,
            "noticePeriod": "15 days",
            "expectedSalary": "95k",
        },
    }
    state = normalize_application_data(data)
    assert state["recruiter"]["jobTitle"] == "Backend Engineer"
    assert state["recruiter"]["minExperienceYears"] == 3.0
    assert state["candidate"]["experienceYears"] == 4.5
    assert state["candidate"]["skills"] == ["Python", "FastAPI"]
    assert state["candidate"]["resumeUrl"] == "https://example.com/resume.pdf"


def test_normalize_application_data_flat():
    data = {
        "jobTitle": "Frontend Engineer",
        "jobDescription": "React and TypeScript engineer",
        "skills": "React, TypeScript",
        "minExperienceYears": "2",
        "resume_url": "/path/to/resume.pdf",
        "candidate_skills": "React, Next.js, Redux",
        "experience_years": "3",
    }
    state = normalize_application_data(data)
    assert state["recruiter"]["jobTitle"] == "Frontend Engineer"
    assert state["recruiter"]["minExperienceYears"] == 2.0
    assert state["candidate"]["experienceYears"] == 3.0
    assert state["candidate"]["skills"] == ["React", "Next.js", "Redux"]
    assert state["candidate"]["resumeUrl"] == "/path/to/resume.pdf"


def test_normalize_application_data_user_sample():
    sample_payload = {
        "jobData": {
            "application": {
                "id": 1,
                "jobPostId": 4,
                "name": "Jane Daonee",
                "email": "jane.doe@example.com",
                "phone": "+1-555-0199",
                "resumeUrl": "https://ezcqfwanzxeshbfhemqx.supabase.co/storage/v1/object/public/resumes/1dc3fae1-30c2-4b58-a6d0-04642bb95435.pdf",
                "currentCity": "San Francisco, CA",
                "currentSalary": "$150,000",
                "expectedSalary": "$180,000",
                "experienceYears": "6 years",
                "portfolioUrl": "https://janedoe.dev",
                "linkedinUrl": "https://linkedin.com/in/janedoe",
                "status": "applied",
                "currentRoundNumber": 1,
                "rejectedAtRound": None,
                "aiMatchScore": None,
                "aiScreeningSummary": None,
                "createdAt": "2026-11-10T15:18:45.901Z",
                "updatedAt": "2026-11-10T15:18:45.901Z",
                "jobPostTitle": "Staff AI Systems Engineer",
                "rounds": [],
            },
            "jobPost": {
                "id": 4,
                "title": "Staff AI Systems Engineer",
                "description": "Updated scope: Driving architectural direction for multi-agent LLM systems and mentorship.",
                "skills": "TypeScript, Python, PyTorch, PostgreSQL, Vector DBs, Kubernetes",
                "minExperienceYears": 0,
                "noticePeriod": "Immediate",
                "salary": "$160,000 - $205,000",
                "location": "Remote (US/EU)",
                "employmentType": "Full Time",
            },
        },
        "returnValue": None,
    }
    state = normalize_application_data(sample_payload)
    assert state["recruiter"]["jobTitle"] == "Staff AI Systems Engineer"
    assert state["candidate"]["experienceYears"] == 6.0


@pytest.mark.anyio
async def test_process_resume_with_user_sample():
    sample_payload = {
        "jobData": {
            "application": {
                "id": 1,
                "jobPostId": 4,
                "name": "Jane Daonee",
                "email": "jane.doe@example.com",
                "phone": "+1-555-0199",
                "resumeUrl": "https://ezcqfwanzxeshbfhemqx.supabase.co/storage/v1/object/public/resumes/1dc3fae1-30c2-4b58-a6d0-04642bb95435.pdf",
                "currentCity": "San Francisco, CA",
                "currentSalary": "$150,000",
                "expectedSalary": "$180,000",
                "experienceYears": "6 years",
                "portfolioUrl": "https://janedoe.dev",
                "linkedinUrl": "https://linkedin.com/in/janedoe",
                "status": "applied",
                "currentRoundNumber": 1,
                "jobPostTitle": "Staff AI Systems Engineer",
            }
        }
    }
    mock_job = MagicMock()
    mock_job.id = "bullmq-job-42"
    mock_job.name = "process-screening"
    mock_job.data = sample_payload
    mock_job.updateProgress = AsyncMock()

    mock_evaluation = {
        "status": "ai_accepted",
        "aiMatchScore": 9.2,
        "matchedSkills": ["Python", "PyTorch", "Distributed Systems"],
        "missingSkills": [],
        "aiScreeningSummary": "Exceptional fit for Staff AI Systems Engineer.",
    }
    mock_reqs = {
        "skills": ["Python", "PyTorch", "Distributed Systems"],
        "minExperienceYears": 5.0,
        "noticePeriod": "",
        "salaryRange": "",
        "location": "",
    }

    async def mock_astream(state):
        yield {"extractRequirements": {"jobRequirements": mock_reqs}}
        yield {"parseResume": {"candidate": {"resumeText": "Experienced AI engineer."}}}
        yield {"evaluateCandidate": {"candidateEvaluation": mock_evaluation}}

    with patch("app.graphs.screening.nodes.screening_graph.astream", side_effect=mock_astream):
        result = await process_resume(mock_job, "test-token")

    assert result["status"] == "completed"
    assert result["applicationId"] == 1
    assert result["jobPostId"] == 4
    assert result["candidateName"] == "Jane Daonee"
    assert result["aiMatchScore"] == 9.2
    assert result["aiScreeningSummary"] == "Exceptional fit for Staff AI Systems Engineer."
    assert result["evaluationStatus"] == "ai_accepted"


@pytest.mark.anyio
async def test_process_resume():
    mock_job = MagicMock()
    mock_job.id = "test-job-123"
    mock_job.name = "process-screening"
    mock_job.data = {
        "applicationId": "app-001",
        "candidateId": "cand-001",
        "recruiter": {
            "jobTitle": "Python Developer",
            "jobDescription": "Looking for a Python dev",
        },
        "candidate": {
            "resumeText": "Python developer with 5 years experience",
            "skills": ["Python"],
        },
    }
    mock_job.updateProgress = AsyncMock()

    mock_evaluation = {
        "status": "ai_accepted",
        "aiMatchScore": 9.0,
        "matchedSkills": ["Python"],
        "missingSkills": [],
        "aiScreeningSummary": "Great candidate for the role.",
    }
    mock_reqs = {
        "skills": ["Python"],
        "minExperienceYears": 2,
        "noticePeriod": "",
        "salaryRange": "",
        "location": "",
    }

    async def mock_astream(state):
        yield {"extractRequirements": {"jobRequirements": mock_reqs}}
        yield {"parseResume": {"candidate": {"resumeText": "Python developer with 5 years experience"}}}
        yield {"evaluateCandidate": {"candidateEvaluation": mock_evaluation}}

    with patch("app.graphs.screening.nodes.screening_graph.astream", side_effect=mock_astream):
        result = await process_resume(mock_job, "test-token")

    assert result["status"] == "completed"
    assert result["jobId"] == "test-job-123"
    assert result["applicationId"] == "app-001"
    assert result["jobRequirements"] == mock_reqs
    assert result["candidateEvaluation"] == mock_evaluation
    assert mock_job.updateProgress.await_count >= 3


def test_create_screening_worker():
    with patch("app.graphs.screening.nodes.Worker") as mock_worker_cls:
        mock_instance = MagicMock()
        mock_worker_cls.return_value = mock_instance
        worker = create_screening_worker(queue_name="test-applications", concurrency=3)
        assert worker == mock_instance
        mock_worker_cls.assert_called_once()
        args, kwargs = mock_worker_cls.call_args
        assert args[0] == "test-applications"
        assert args[1] == process_resume
        assert kwargs["opts"]["concurrency"] == 3


def test_create_screening_worker_default_queue():
    with patch("app.graphs.screening.nodes.Worker") as mock_worker_cls:
        mock_instance = MagicMock()
        mock_worker_cls.return_value = mock_instance
        worker = create_screening_worker()
        assert worker == mock_instance
        mock_worker_cls.assert_called_once()
        args, _ = mock_worker_cls.call_args
        assert args[0] in ("screening-processing", "process-screening")


@pytest.mark.anyio
async def test_user_exact_payload_e2e_normalization_and_processing():
    user_payload = {
        "jobData": {
            "application": {
                "id": 2,
                "jobPostId": 4,
                "name": "Jane Daonee",
                "email": "jane.doe@example.com",
                "phone": "+1-555-0199",
                "resumeUrl": "https://ezcqfwanzxeshbfhemqx.supabase.co/storage/v1/object/public/resumes/c1859eb8-2809-499e-9f6e-861c0d357166.pdf",
                "currentCity": "San Francisco, CA",
                "currentSalary": "$150,000",
                "expectedSalary": "$180,000",
                "experienceYears": "6 years",
                "portfolioUrl": "https://janedoe.dev",
                "linkedinUrl": "https://linkedin.com/in/janedoe",
                "status": "applied",
                "currentRoundNumber": 1,
                "rejectedAtRound": None,
                "aiMatchScore": None,
                "aiScreeningSummary": None,
                "createdAt": "2026-11-10T23:57:56.714Z",
                "updatedAt": "2026-11-10T23:57:56.714Z",
                "jobPostTitle": "Staff AI Systems Engineer",
                "jobPost": {
                    "id": 4,
                    "title": "Staff AI Systems Engineer",
                    "description": "Updated scope: Driving architectural direction for multi-agent LLM systems and mentorship.",
                    "skills": "TypeScript, Python, PyTorch, PostgreSQL, Vector DBs, Kubernetes",
                    "minExperienceYears": 0,
                    "noticePeriod": "Immediate",
                    "salary": "$160,000 - $205,000",
                    "location": "Remote (US/EU)",
                    "employmentType": "Full Time",
                },
                "rounds": [
                    {
                        "id": 3,
                        "applicationId": 2,
                        "roundId": 17,
                        "roundNumber": 1,
                        "status": "pending",
                        "result": "pending",
                        "score": None,
                        "scheduledAt": None,
                        "completedAt": None,
                        "feedback": None,
                        "createdAt": "2026-11-10T23:57:56.714Z",
                        "updatedAt": "2026-11-10T23:57:56.714Z",
                    },
                    {
                        "id": 4,
                        "applicationId": 2,
                        "roundId": 18,
                        "roundNumber": 2,
                        "status": "pending",
                        "result": "pending",
                        "score": None,
                        "scheduledAt": None,
                        "completedAt": None,
                        "feedback": None,
                        "createdAt": "2026-11-10T23:57:56.714Z",
                        "updatedAt": "2026-11-10T23:57:56.714Z",
                    },
                ],
            },
            "jobPost": {
                "id": 4,
                "title": "Staff AI Systems Engineer",
                "description": "Updated scope: Driving architectural direction for multi-agent LLM systems and mentorship.",
                "skills": "TypeScript, Python, PyTorch, PostgreSQL, Vector DBs, Kubernetes",
                "minExperienceYears": 0,
                "noticePeriod": "Immediate",
                "salary": "$160,000 - $205,000",
                "location": "Remote (US/EU)",
                "employmentType": "Full Time",
            },
        },
        "returnValue": None,
    }

    state = normalize_application_data(user_payload)
    assert state["recruiter"]["jobPostId"] == 4
    assert state["recruiter"]["jobTitle"] == "Staff AI Systems Engineer"
    assert "TypeScript, Python, PyTorch" in state["recruiter"]["skills"]
    assert state["recruiter"]["minExperienceYears"] == 0.0
    assert state["recruiter"]["location"] == "Remote (US/EU)"
    assert state["candidate"]["id"] == 2
    assert state["candidate"]["name"] == "Jane Daonee"
    assert state["candidate"]["experienceYears"] == 6.0
    assert state["candidate"]["expectedSalary"] == "$180,000"
    assert state["candidate"]["currentCity"] == "San Francisco, CA"
    assert state["candidate"]["resumeUrl"].endswith(".pdf")

    mock_job = MagicMock()
    mock_job.id = "bullmq-user-sample-job"
    mock_job.name = "process-application"
    mock_job.data = user_payload
    mock_job.updateProgress = AsyncMock()

    mock_evaluation = {
        "status": "ai_accepted",
        "aiMatchScore": 9.5,
        "matchedSkills": ["TypeScript", "Python", "PyTorch", "Kubernetes"],
        "missingSkills": [],
        "aiScreeningSummary": "Outstanding multi-agent architecture and AI systems background.",
    }
    mock_reqs = {
        "skills": ["TypeScript", "Python", "PyTorch", "Kubernetes"],
        "minExperienceYears": 0.0,
        "noticePeriod": "Immediate",
        "salaryRange": "$160,000 - $205,000",
        "location": "Remote (US/EU)",
    }

    async def mock_astream(st):
        yield {"extractRequirements": {"jobRequirements": mock_reqs}}
        yield {"parseResume": {"candidate": {"resumeText": "Extensive LLM & Multi-Agent systems experience"}}}
        yield {"evaluateCandidate": {"candidateEvaluation": mock_evaluation}}

    with patch("app.graphs.screening.nodes.screening_graph.astream", side_effect=mock_astream):
        res = await process_resume(mock_job, "test-token")

    assert res["status"] == "completed"
    assert res["applicationId"] == 2
    assert res["jobPostId"] == 4
    assert res["candidateName"] == "Jane Daonee"
    assert res["aiMatchScore"] == 9.5
    assert res["evaluationStatus"] == "ai_accepted"
    assert res["matchedSkills"] == ["TypeScript", "Python", "PyTorch", "Kubernetes"]
    assert mock_job.updateProgress.await_count >= 3


@pytest.mark.anyio
async def test_send_screening_result_matches_user_spec():
    from app.graphs.screening.nodes import send_screening_result

    eval_data = {
        "status": "ai_rejected",
        "aiMatchScore": 2,
        "matchedSkills": [],
        "missingSkills": [
            "Staff AI Architecture",
            "Multi-Agent Systems",
            "Mentorship",
        ],
        "aiScreeningSummary": (
            "The candidate's skills focus on full stack web development technologies "
            "such as ReactJs, Angular, and Nodejs, with no evidence of experience in "
            "architectural direction for multi-agent LLM systems or mentorship. Although "
            "the candidate has 6 years of experience, the critical required skills for the "
            "Staff AI Systems Engineer role are missing, resulting in a poor match."
        ),
    }

    mock_resp = MagicMock()
    mock_resp.status_code = 200
    mock_resp.headers = {"content-type": "application/json"}
    mock_resp.json.return_value = {"success": True, "message": "Saved"}

    with patch("httpx.AsyncClient.post", new_callable=AsyncMock) as mock_post:
        mock_post.return_value = mock_resp
        res = await send_screening_result(12, eval_data)

    assert res["statusCode"] == 200
    mock_post.assert_called_once()
    call_url = mock_post.call_args[0][0]
    call_kwargs = mock_post.call_args[1]

    assert call_url == "http://localhost:5001/api/job-applications/12/ai-screening-result"
    assert call_kwargs["json"]["applicationId"] == 12
    assert call_kwargs["json"]["aiMatchScore"] == 2
    assert call_kwargs["json"]["status"] == "ai_rejected"
    assert call_kwargs["json"]["matchedSkills"] == []
    assert call_kwargs["json"]["missingSkills"] == [
        "Staff AI Architecture",
        "Multi-Agent Systems",
        "Mentorship",
    ]
    assert "The candidate's skills focus on full stack" in call_kwargs["json"]["aiScreeningSummary"]
    assert call_kwargs["headers"]["x-internal-api-key"] == "125378NDCNCM@890DNC"


def test_get_screening_callback_url_env_variations():
    from app.core.config import Settings

    s_local = Settings(BACKEND_BASE_URL="http://localhost:5001")
    assert s_local.get_screening_callback_url(42) == "http://localhost:5001/api/job-applications/42/ai-screening-result"

    s_prod = Settings(BACKEND_BASE_URL="https://api.mycompany.com")
    assert s_prod.get_screening_callback_url(99) == "https://api.mycompany.com/api/job-applications/99/ai-screening-result"

    s_trailing = Settings(BACKEND_BASE_URL="https://api.mycompany.com/")
    assert s_trailing.get_screening_callback_url("abc") == "https://api.mycompany.com/api/job-applications/abc/ai-screening-result"


def test_is_local_env_detection():
    with patch.dict("os.environ", {"USE_STATIC_SCREENING": "true"}):
        assert is_local_env() is True

    with patch.dict("os.environ", {"USE_STATIC_SCREENING": "false", "ENVIRONMENT": "production"}):
        with patch("app.graphs.screening.nodes.settings.USE_STATIC_SCREENING", None):
            with patch("app.graphs.screening.nodes.settings.ENVIRONMENT", "production"):
                assert is_local_env() is False

    with patch.dict("os.environ", {"USE_STATIC_SCREENING": "false", "ENVIRONMENT": "development"}):
        with patch("app.graphs.screening.nodes.settings.USE_STATIC_SCREENING", None):
            with patch("app.graphs.screening.nodes.settings.ENVIRONMENT", "development"):
                assert is_local_env() is True


def test_evaluate_candidate_local_static_pass():
    state = {
        "recruiter": {
            "jobTitle": "Senior AI Engineer",
            "skills": "Python, LLMs, FastAPI",
        },
        "candidate": {
            "name": "Alex Developer",
            "skills": ["Python", "LangChain"],
            "experienceYears": 5.0,
            "resumeText": "Experienced AI engineer building LLM applications.",
        },
        "jobRequirements": {
            "skills": ["Python", "LLMs", "FastAPI"],
            "minExperienceYears": 3.0,
            "noticePeriod": "30 days",
            "salaryRange": "$120k",
            "location": "Remote",
        },
    }

    with patch("app.graphs.screening.nodes.is_local_env", return_value=True):
        result = evaluateCandidate(state)

    eval_data = result["candidateEvaluation"]
    assert eval_data["status"] == "ai_accepted"
    assert eval_data["aiMatchScore"] >= 7.5
    assert len(eval_data["missingSkills"]) == 0
    assert "Alex Developer" in eval_data["aiScreeningSummary"]
    assert "Senior AI Engineer" in eval_data["aiScreeningSummary"]


def test_extract_requirements_local_static():
    state = {
        "recruiter": {
            "jobTitle": "Backend Lead",
            "skills": "Go, Docker, Kubernetes",
            "minExperienceYears": 4.0,
            "noticePeriod": "Immediate",
            "salaryRange": "$130k-$160k",
            "location": "New York, NY",
        },
        "candidate": {},
    }

    with patch("app.graphs.screening.nodes.is_local_env", return_value=True):
        result = extractRequirements(state)

    reqs = result["jobRequirements"]
    assert reqs["skills"] == ["Go", "Docker", "Kubernetes"]
    assert reqs["minExperienceYears"] == 4.0
    assert reqs["noticePeriod"] == "Immediate"
    assert reqs["location"] == "New York, NY"
