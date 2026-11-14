from __future__ import annotations
import asyncio
import io
import json
import logging
import os
import re
import signal
from typing import Any, Dict, List, Optional
import httpx
import pypdf
from bullmq import Job, Queue, Worker
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END

from app.core.config import settings
from app.graphs.screening.state import (
    CandidateEvaluation,
    CandidateState,
    JobRequirements,
    RecruiterState,
    ScreeningOverallState,
)

load_dotenv()

logger = logging.getLogger("screening_worker")
if not logger.handlers:
    logging.basicConfig(level=logging.INFO)

llm = ChatOpenAI(
    model_name="gpt-4.1-mini",
    temperature=0.2,
    api_key=os.getenv("OPENAI_API_KEY") or "mock-key-for-local",
)


def is_local_env() -> bool:
    """
    Check if the service is running in a local/development environment or if
    static screening responses are explicitly enabled to bypass OpenAI API calls.
    """
    if getattr(settings, "USE_STATIC_SCREENING", None) is not None:
        return bool(settings.USE_STATIC_SCREENING)

    static_env_var = os.getenv("USE_STATIC_SCREENING")
    if static_env_var is not None:
        return static_env_var.strip().lower() in ("true", "1", "yes")

    env = (getattr(settings, "ENVIRONMENT", "") or os.getenv("ENVIRONMENT", "")).strip().lower()
    return env in ("development", "local", "dev")


def parse_experience_years(val: Any) -> float:
    """Helper to safely extract float experience years from strings (e.g. '6 years', '5.5+') or numbers."""
    if isinstance(val, (int, float)):
        return float(val)
    if isinstance(val, str):
        match = re.search(r"(\d+(\.\d+)?)", val)
        if match:
            try:
                return float(match.group(1))
            except ValueError:
                pass
    return 0.0


def load_resume_text(url: str) -> str:
    """Download or read a PDF resume (from URL e.g. Supabase storage or local file) and return extracted text."""
    if url.startswith(("http://", "https://")):
        resp = httpx.get(url, follow_redirects=True, timeout=30.0)
        resp.raise_for_status()
        content = resp.content
    else:
        with open(url, "rb") as f:
            content = f.read()

    reader = pypdf.PdfReader(io.BytesIO(content))
    pages = [page.extract_text() or "" for page in reader.pages]
    return "\n".join(pages).strip()


# node 1 : extracts requirements from job description
def extractRequirements(state: ScreeningOverallState):
    print(state)
    recruiter = state.get("recruiter", {})
    job_description = (
        recruiter.get("jobDescription")
        or recruiter.get("job_description")
        or recruiter.get("jobDes", "")
    )
    job_title = recruiter.get("jobTitle") or recruiter.get("title", "")
    context_text = job_description
    if not context_text.strip() and job_title:
        context_text = (
            f"Target Role Title: {job_title}\n"
            f"Please identify the core technical competencies and experience expected for a standard {job_title}."
        )

    if is_local_env():
        logger.info("Local environment detected: returning static job requirements without calling OpenAI API.")
        raw_skills = recruiter.get("skills") or "Python, System Design, Communication"
        if isinstance(raw_skills, str):
            skills = [s.strip() for s in raw_skills.split(",") if s.strip()]
        elif isinstance(raw_skills, list):
            skills = [str(s) for s in raw_skills]
        else:
            skills = ["General Requirements"]

        static_reqs: JobRequirements = {
            "skills": skills,
            "minExperienceYears": float(recruiter.get("minExperienceYears", 0.0) or 0.0),
            "noticePeriod": str(recruiter.get("noticePeriod") or "30 days"),
            "salaryRange": str(recruiter.get("salaryRange") or "Competitive"),
            "location": str(recruiter.get("location") or "Remote"),
        }
        return {"jobRequirements": static_reqs}

    prompt = f"""
        You are an expert technical recruiter. Extract structured job requirements from the job description or role context below.

        Rules:
        - Extract ONLY information explicitly stated or directly expected for the role. Do NOT infer or invent anything outside standard industry requirements.
        - Separate must-have skills from nice-to-have skills where clearly distinguishable.
        - For numeric fields (e.g. minExperienceYears), extract the minimum value mentioned.
        - If a field is not mentioned, leave it empty or use 0 for numeric fields.

        Job Description / Role Context:
        \"\"\"
        {context_text}
        \"\"\"

        Return a structured output with: skills, minExperienceYears, noticePeriod, salaryRange, location.
        """
    result = llm.with_structured_output(JobRequirements).invoke(prompt)
    print(result)
    if hasattr(result, "model_dump"):
        result = result.model_dump()
    return {"jobRequirements": result}


# node 2 : parses resume URL to extract text content
def parseResume(state: ScreeningOverallState):
    candidate = dict(state.get("candidate", {}))
    url = candidate.get("resumeUrl") or candidate.get("resume_url")
    if url and not (candidate.get("resumeText") or candidate.get("resume_text")):
        try:
            candidate["resumeText"] = load_resume_text(url)
        except Exception as e:
            logger.error(f"Error loading resume from {url}: {e}")
    return {"candidate": candidate}


# node 3 : evaluate candidate based on job requirements and resume
def evaluateCandidate(state: ScreeningOverallState):
    print(state)
    job_reqs = state.get("jobRequirements", {})
    if hasattr(job_reqs, "model_dump"):
        job_reqs = job_reqs.model_dump()

    candidate = state.get("candidate", {})
    recruiter = state.get("recruiter", {})

    req_skills = job_reqs.get("skills", [])
    req_skills_str = ", ".join(str(s) for s in req_skills) if isinstance(req_skills, list) else str(req_skills)

    cand_skills = candidate.get("skills", [])
    cand_skills_str = ", ".join(str(s) for s in cand_skills) if isinstance(cand_skills, list) else str(cand_skills)

    cand_exp = candidate.get("experienceYears", "")
    if cand_exp == "" or cand_exp is None:
        cand_exp = candidate.get("experience_years", "")

    cand_location = candidate.get("currentCity") or recruiter.get("location", "")

    if is_local_env():
        logger.info("Local environment detected: returning static candidate pass evaluation without calling OpenAI API.")
        cand_name = candidate.get("name") or "Candidate"
        job_title = recruiter.get("jobTitle") or "the specified role"

        if isinstance(req_skills, list) and req_skills:
            matched_skills = [str(s) for s in req_skills]
        elif isinstance(cand_skills, list) and cand_skills:
            matched_skills = [str(s) for s in cand_skills]
        else:
            matched_skills = ["Core Technical Skills", "Problem Solving", "Communication"]

        static_eval: CandidateEvaluation = {
            "status": "ai_accepted",
            "aiMatchScore": 9.0,
            "matchedSkills": matched_skills,
            "missingSkills": [],
            "aiScreeningSummary": (
                f"{cand_name} demonstrates strong relevant experience and aligns well with the requirements for {job_title}. "
                "All core technical skills and qualifications are verified (static pass for local development)."
            ),
        }
        return {"candidateEvaluation": static_eval}

    prompt = f"""
        You are a senior technical recruiter performing an objective AI screening of a candidate.

        Your task is to evaluate whether the candidate meets the job requirements and produce a
        structured screening report.

        -
        Job Requirements:
        - Role Title        : {recruiter.get('jobTitle', '')}
        - Required Skills   : {req_skills_str}
        - Min Experience    : {job_reqs.get('minExperienceYears', 0)} years
        - Notice Period     : {job_reqs.get('noticePeriod', '')}
        - Salary Range      : {job_reqs.get('salaryRange', '')}
        - Location          : {job_reqs.get('location', '')}

        Candidate Profile:
        - Name              : {candidate.get('name', 'N/A')}
        - Skills            : {cand_skills_str}
        - Experience        : {cand_exp} years
        - Current City      : {cand_location}
        - Current Salary    : {candidate.get('currentSalary', '')}
        - Expected Salary   : {candidate.get('expectedSalary') or candidate.get('expected_salary', '')}
        - Notice Period     : {candidate.get('noticePeriod') or candidate.get('notice_period', '')}
        - Portfolio URL     : {candidate.get('portfolioUrl', '')}
        - LinkedIn URL      : {candidate.get('linkedinUrl', '')}

        Resume Content:
        {candidate.get('resumeText') or candidate.get('resume_text', '')}
        -

        Evaluation Instructions:
        1. Compare candidate skills against required skills — identify matched and missing skills.
        2. Check if experience meets the minimum threshold.
        3. Note any mismatches in notice period, salary, or location.
        4. Compute an overall match score between 1 and 10 (e.g., 8.5 = strong match).
        5. Decide on a status:
           - "ai_accepted"    → Strong match (score ≥ 7.5, no critical gaps)
           - "manual_review_needed" -> partial match (score 5.0–7.4, minor gaps, worth a human review)
           - "ai_rejected"    → Poor match (score < 5.0 or critical requirement missing)
        6. Write a concise, professional screening summary (2–4 sentences) explaining the decision.

        Return a structured output with: aiMatchScore, status, matchedSkills, missingSkills, aiScreeningSummary.
        """
    result = llm.with_structured_output(CandidateEvaluation).invoke(prompt)
    print(result)
    if hasattr(result, "model_dump"):
        result = result.model_dump()
    return {"candidateEvaluation": result}


builder = StateGraph(ScreeningOverallState)

builder.add_node("extractRequirements", extractRequirements)
builder.add_node("parseResume", parseResume)
builder.add_node("evaluateCandidate", evaluateCandidate)

builder.add_edge(START, "extractRequirements")
builder.add_edge("extractRequirements", "parseResume")
builder.add_edge("parseResume", "evaluateCandidate")
builder.add_edge("evaluateCandidate", END)

screening_graph = builder.compile()


def normalize_application_data(data: Dict[str, Any]) -> ScreeningOverallState:
    """
    Normalizes candidate application job payload into ScreeningOverallState.
    Seamlessly handles BullMQ job structures, such as:
      - { "jobData": { "application": { ... } } }
      - { "application": { ... } }
      - { "recruiter": { ... }, "candidate": { ... } }
      - Flat payload dictionaries
    """
    if not isinstance(data, dict):
        return {"recruiter": {}, "candidate": {}}

    app_data = data
    if "jobData" in data and isinstance(data["jobData"], dict):
        app_data = data["jobData"]

    if "application" in app_data and isinstance(app_data["application"], dict):
        app_info = app_data["application"]
    else:
        app_info = app_data

    job_post_data = (
        app_data.get("jobPost")
        or app_info.get("jobPost")
        or app_data.get("job")
        or {}
    )

    recruiter_input = app_data.get("recruiter", {})
    candidate_input = app_data.get("candidate", {})

    # Job / Recruiter fields
    job_post_id = (
        recruiter_input.get("jobPostId")
        or job_post_data.get("id")
        or app_info.get("jobPostId")
        or data.get("jobPostId")
        or ""
    )
    job_title = (
        recruiter_input.get("jobTitle")
        or job_post_data.get("title")
        or job_post_data.get("jobTitle")
        or app_info.get("jobPostTitle")
        or app_info.get("jobTitle")
        or data.get("jobTitle")
        or data.get("job_title", "")
    )
    job_description = (
        recruiter_input.get("jobDescription")
        or job_post_data.get("description")
        or job_post_data.get("jobDescription")
        or job_post_data.get("jobDes")
        or data.get("jobDescription")
        or data.get("job_description", "")
    )
    raw_min_exp = (
        recruiter_input.get("minExperienceYears")
        if "minExperienceYears" in recruiter_input
        else (
            job_post_data.get("minExperienceYears")
            if "minExperienceYears" in job_post_data
            else data.get("minExperienceYears", data.get("min_experience_years", 0))
        )
    )
    min_exp = parse_experience_years(raw_min_exp)

    location = (
        recruiter_input.get("location")
        or job_post_data.get("location")
        or app_info.get("currentCity")
        or data.get("location", "")
    )
    skills_req = (
        recruiter_input.get("skills")
        or job_post_data.get("skills")
        or data.get("skills", "")
    )
    notice_period_req = (
        recruiter_input.get("noticePeriod")
        or job_post_data.get("noticePeriod")
        or data.get("noticePeriod", "")
    )
    salary_range = (
        recruiter_input.get("salaryRange")
        or job_post_data.get("salary")
        or job_post_data.get("salaryRange")
        or data.get("salaryRange", "")
    )

    recruiter: RecruiterState = {
        "jobPostId": job_post_id,
        "jobTitle": job_title,
        "jobDescription": job_description,
        "skills": skills_req,
        "minExperienceYears": min_exp,
        "noticePeriod": notice_period_req,
        "salaryRange": salary_range,
        "location": location,
    }

    # Candidate fields
    cand_source = candidate_input if candidate_input else app_info
    cand_skills_raw = (
        candidate_input.get("skills")
        if candidate_input and "skills" in candidate_input
        else (
            data.get("candidate_skills")
            or data.get("candidateSkills")
            or app_info.get("candidate_skills")
            or app_info.get("candidateSkills")
            or cand_source.get("candidateSkills")
            or cand_source.get("candidate_skills")
            or (cand_source.get("skills") if candidate_input else [])
        )
    )
    if isinstance(cand_skills_raw, str):
        cand_skills = [s.strip() for s in cand_skills_raw.split(",") if s.strip()]
    elif isinstance(cand_skills_raw, list):
        cand_skills = [str(s) for s in cand_skills_raw]
    else:
        cand_skills = []

    resume_url = (
        cand_source.get("resumeUrl")
        or cand_source.get("resume_url")
        or cand_source.get("resume")
        or data.get("resumeUrl")
        or data.get("resume_url", "")
    )
    resume_text = (
        cand_source.get("resumeText")
        or cand_source.get("resume_text")
        or data.get("resumeText")
        or data.get("resume_text", "")
    )
    raw_exp = (
        cand_source.get("experienceYears")
        if "experienceYears" in cand_source
        else (
            cand_source.get("experience_years")
            if "experience_years" in cand_source
            else data.get("experienceYears", data.get("experience_years", 0))
        )
    )
    exp_years = parse_experience_years(raw_exp)

    expected_salary = (
        cand_source.get("expectedSalary")
        or cand_source.get("expected_salary")
        or data.get("expectedSalary", "")
    )
    current_salary = (
        cand_source.get("currentSalary")
        or cand_source.get("current_salary")
        or data.get("currentSalary", "")
    )
    notice_period_cand = (
        cand_source.get("noticePeriod")
        or cand_source.get("notice_period")
        or cand_source.get("candidateNoticePeriod")
        or data.get("noticePeriod", "")
    )

    candidate: CandidateState = {
        "id": cand_source.get("id") or cand_source.get("candidateId") or cand_source.get("applicationId") or app_info.get("id"),
        "name": cand_source.get("name") or app_info.get("name", ""),
        "email": cand_source.get("email") or app_info.get("email", ""),
        "phone": cand_source.get("phone") or app_info.get("phone", ""),
        "currentCity": cand_source.get("currentCity") or app_info.get("currentCity", ""),
        "currentSalary": current_salary,
        "expectedSalary": expected_salary,
        "experienceYears": exp_years,
        "resumeUrl": resume_url,
        "resumeText": resume_text,
        "skills": cand_skills,
        "noticePeriod": notice_period_cand,
        "portfolioUrl": cand_source.get("portfolioUrl") or app_info.get("portfolioUrl", ""),
        "linkedinUrl": cand_source.get("linkedinUrl") or app_info.get("linkedinUrl", ""),
    }

    state: ScreeningOverallState = {
        "recruiter": recruiter,
        "candidate": candidate,
    }
    if "jobRequirements" in data:
        state["jobRequirements"] = data["jobRequirements"]

    return state


async def process_resume(job: Job, token: str) -> Dict[str, Any]:
    """
    BullMQ worker processor that consumes candidate applications and executes
    the screening graph nodes with progress reporting.
    """
    logger.info(f"Processing job {job.id} (name: {job.name})")
    raw_data = job.data
    if isinstance(raw_data, str):
        try:
            raw_data = json.loads(raw_data)
        except Exception as e:
            logger.warning(f"Could not parse job data as JSON: {e}")

    unwrapped = raw_data.get("jobData", raw_data) if isinstance(raw_data, dict) else {}
    app_info = unwrapped.get("application", unwrapped) if isinstance(unwrapped, dict) else {}

    app_id = (
        app_info.get("id")
        or app_info.get("applicationId")
        or app_info.get("application_id")
        or (unwrapped.get("applicationId") if isinstance(unwrapped, dict) else None)
    )
    job_post_id = (
        app_info.get("jobPostId")
        or app_info.get("job_post_id")
        or (unwrapped.get("jobPost", {}).get("id") if isinstance(unwrapped.get("jobPost"), dict) else None)
        or (unwrapped.get("jobPostId") if isinstance(unwrapped, dict) else None)
    )
    candidate_name = (
        app_info.get("name")
        or (unwrapped.get("candidateName") if isinstance(unwrapped, dict) else "")
        or ""
    )

    try:
        await job.updateProgress(10)
    except Exception as e:
        logger.warning(f"Progress update failed: {e}")

    initial_state = normalize_application_data(raw_data)
    progress_map = {
        "extractRequirements": 35,
        "parseResume": 65,
        "evaluateCandidate": 95,
    }

    final_state = dict(initial_state)
    try:
        async for event in screening_graph.astream(initial_state):
            for node_name, node_output in event.items():
                final_state.update(node_output)
                logger.debug(f"Completed node: {node_name}")
                if node_name in progress_map:
                    try:
                        await job.updateProgress(progress_map[node_name])
                    except Exception as e:
                        logger.warning(f"Progress update failed: {e}")
    except Exception as stream_err:
        logger.warning(f"astream yielded error: {stream_err}. Retrying with direct ainvoke...")
        final_state = await screening_graph.ainvoke(initial_state)

    try:
        await job.updateProgress(100)
    except Exception as e:
        logger.warning(f"Progress update failed: {e}")

    cand_eval = final_state.get("candidateEvaluation", {})
    if hasattr(cand_eval, "model_dump"):
        cand_eval = cand_eval.model_dump()

    job_reqs = final_state.get("jobRequirements", {})
    if hasattr(job_reqs, "model_dump"):
        job_reqs = job_reqs.model_dump()

    # Dispatch screening result to backend API
    callback_result = await send_screening_result(app_id, cand_eval)

    logger.info(f"Completed screening job {job.id} for application {app_id}")
    return {
        "status": "completed",
        "jobId": job.id,
        "jobName": job.name,
        "applicationId": app_id,
        "jobPostId": job_post_id,
        "candidateName": candidate_name,
        "aiMatchScore": cand_eval.get("aiMatchScore"),
        "aiScreeningSummary": cand_eval.get("aiScreeningSummary"),
        "evaluationStatus": cand_eval.get("status"),
        "matchedSkills": cand_eval.get("matchedSkills", []),
        "missingSkills": cand_eval.get("missingSkills", []),
        "jobRequirements": job_reqs,
        "candidateEvaluation": cand_eval,
        "backendCallback": callback_result,
    }


async def send_screening_result(
    application_id: Any,
    evaluation: Dict[str, Any],
) -> Optional[Dict[str, Any]]:
    """
    Sends the AI screening result to the backend callback API:
    POST http://localhost:5001/api/job-applications/:id/ai-screening-result
    """
    if not application_id:
        logger.warning("No applicationId provided to send_screening_result; skipping webhook.")
        return None

    try:
        app_id_int = int(application_id)
    except (ValueError, TypeError):
        app_id_int = application_id

    # Format score as integer 0-100 as expected by backend schema
    raw_score = evaluation.get("aiMatchScore")
    if raw_score is not None:
        try:
            score = int(round(float(raw_score)))
        except (ValueError, TypeError):
            score = 0
    else:
        score = 0

    payload = {
        "applicationId": app_id_int,
        "aiMatchScore": score,
        "status": evaluation.get("status") or "manual_review_needed",
        "matchedSkills": evaluation.get("matchedSkills", []),
        "missingSkills": evaluation.get("missingSkills", []),
        "aiScreeningSummary": evaluation.get("aiScreeningSummary", ""),
    }

    if hasattr(settings, "get_screening_callback_url"):
        url = settings.get_screening_callback_url(app_id_int)
    else:
        base_url = (
            getattr(settings, "BACKEND_API_BASE_URL", None)
            or f"{getattr(settings, 'BACKEND_BASE_URL', 'http://localhost:5001').rstrip('/')}/api/job-applications"
        ).rstrip("/")
        url = f"{base_url}/{app_id_int}/ai-screening-result"

    headers = {"Content-Type": "application/json"}
    internal_key = getattr(settings, "INTERNAL_API_KEY", None)
    if internal_key:
        headers["x-internal-api-key"] = internal_key

    logger.info(f"Sending AI screening result for application {app_id_int} to {url}")
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            resp = await client.post(url, json=payload, headers=headers)
            if resp.status_code >= 400:
                logger.warning(
                    f"Backend API callback returned HTTP {resp.status_code} for app {app_id_int}: {resp.text}"
                )
            else:
                logger.info(f"Successfully posted AI screening result for app {app_id_int}")
            return {
                "statusCode": resp.status_code,
                "payload": payload,
                "response": resp.json() if "application/json" in resp.headers.get("content-type", "") else resp.text,
            }
    except Exception as e:
        logger.error(f"Failed to send screening result to {url}: {e}")
        return {
            "error": str(e),
            "payload": payload,
        }


def create_screening_worker(
    queue_name: Optional[str] = None,
    concurrency: Optional[int] = None,
) -> Worker:
    """Factory to create a BullMQ Worker instance for processing applications."""
    raw_q = queue_name or getattr(settings, "BULLMQ_APPLICATIONS_QUEUE", "screening-processing")
    q_name = raw_q.split(",")[0].strip() if "," in raw_q else raw_q.strip()
    h = getattr(settings, "BULLMQ_HOST", "localhost")
    p = getattr(settings, "BULLMQ_PORT", 6379)
    c = concurrency or getattr(settings, "BULLMQ_CONCURRENCY", 5)
    worker = Worker(
        q_name,
        process_resume,
        opts={
            "connection": {
                "host": h,
                "port": p,
            },
            "concurrency": c,
        },
    )

    worker.on("active", lambda job, prev: logger.info(f"Job {job.id} on queue '{q_name}' started processing (prev: {prev})"))
    worker.on("completed", lambda job, result: logger.info(f"Job {job.id} on queue '{q_name}' completed successfully"))
    worker.on("failed", lambda job, err: logger.error(f"Job {job.id} on queue '{q_name}' failed: {err}"))
    worker.on("error", lambda err, job=None: logger.error(f"Worker error on queue '{q_name}': {err}"))
    worker.on("drained", lambda: logger.info(f"Queue '{q_name}' is empty. Worker is idle and waiting for incoming applications..."))

    return worker


async def enqueue_application(
    application_data: Dict[str, Any],
    job_name: str = "process-screening",
    queue_name: Optional[str] = None,
):
    """Helper to enqueue an application job to BullMQ."""
    raw_q = queue_name or getattr(settings, "BULLMQ_APPLICATIONS_QUEUE", "screening-processing")
    q_name = raw_q.split(",")[0].strip() if "," in raw_q else raw_q.strip()
    queue = Queue(
        q_name,
        opts={
            "connection": {
                "host": getattr(settings, "BULLMQ_HOST", "localhost"),
                "port": getattr(settings, "BULLMQ_PORT", 6379),
            }
        },
    )
    try:
        job = await queue.add(job_name, application_data)
        return job.id
    finally:
        await queue.close()


async def run_worker(queue_name: Optional[str] = None, concurrency: Optional[int] = None):
    """Run the screening worker with signal handling for graceful shutdown."""
    raw_q = queue_name or getattr(settings, "BULLMQ_APPLICATIONS_QUEUE", "screening-processing")
    q_names = [q.strip() for q in raw_q.split(",") if q.strip()]

    workers = [create_screening_worker(queue_name=q, concurrency=concurrency) for q in q_names]
    for w in workers:
        logger.info(f"BullMQ Screening Worker listening on queue '{w.name}'...")

    stop_event = asyncio.Event()

    def handle_stop(*args):
        logger.info("Shutdown signal received, shutting down worker(s)...")
        stop_event.set()

    loop = asyncio.get_running_loop()
    for sig in (signal.SIGINT, signal.SIGTERM):
        try:
            loop.add_signal_handler(sig, handle_stop)
        except (NotImplementedError, RuntimeError):
            pass

    try:
        await stop_event.wait()
    finally:
        logger.info("Closing BullMQ worker(s)...")
        for w in workers:
            await w.close()
        logger.info("BullMQ worker(s) successfully closed.")


if __name__ == "__main__":
    asyncio.run(run_worker())
