from __future__ import annotations
import io
import os
import httpx
import pypdf
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langgraph.graph import StateGraph, START, END
from app.graphs.screening.state import *

load_dotenv()

llm = ChatOpenAI(
    model_name="gpt-4.1-mini",
    temperature=0.2,
    api_key=os.getenv("OPENAI_API_KEY")
)


def load_resume_text(url: str) -> str:
    """Download or read a PDF resume and return extracted text."""
    if url.startswith(("http://", "https://")):
        content = httpx.get(url, follow_redirects=True).content
    else:
        with open(url, "rb") as f:
            content = f.read()

    reader = pypdf.PdfReader(io.BytesIO(content))
    return "\n".join([page.extract_text() or "" for page in reader.pages]).strip()


# node 1 : extracts requirements from job description
def extractRequirements(state: ScreeningOverallState):
    print(state)
    job_description = state.get("recruiter", {}).get("jobDescription") or state.get("recruiter", {}).get("jobDes", "")
    prompt = f"""
        You are an expert technical recruiter. Extract structured job requirements from the job description below.

        Rules:
        - Extract ONLY information explicitly stated in the job description. Do NOT infer or invent anything.
        - Separate must-have skills from nice-to-have skills where clearly distinguishable.
        - For numeric fields (e.g. minExperienceYears), extract the minimum value mentioned.
        - If a field is not mentioned, leave it empty or use 0 for numeric fields.

        Job Description:
        \"\"\"
        {job_description}
        \"\"\"

        Return a structured output with: skills, minExperienceYears, noticePeriod, salaryRange, location.
        """
    result = llm.with_structured_output(JobRequirements).invoke(prompt)
    print(result)
    return {"jobRequirements": result}


# node 2 : parses resume URL to extract text content
def parseResume(state: ScreeningOverallState):
    candidate = dict(state.get("candidate", {}))
    url = candidate.get("resumeUrl")
    if url and not candidate.get("resumeText"):
        candidate["resumeText"] = load_resume_text(url)
    return {"candidate": candidate}


# node 3 : evaluate candidate based on job requirements and resume
def evaluateCandidate(state: ScreeningOverallState):
    print(state)
    prompt = f"""
        You are a senior technical recruiter performing an objective AI screening of a candidate.

        Your task is to evaluate whether the candidate meets the job requirements and produce a
        structured screening report.

        -
        Job Requirements:
        - Required Skills   : {", ".join(state['jobRequirements']['skills'])}
        - Min Experience    : {state['jobRequirements']['minExperienceYears']} years
        - Notice Period     : {state['jobRequirements']['noticePeriod']}
        - Salary Range      : {state['jobRequirements']['salaryRange']}
        - Location          : {state['jobRequirements']['location']}

        Candidate Profile:
        - Skills            : {", ".join(state['candidate'].get('skills', []))}
        - Experience        : {state['candidate'].get('experienceYears', '')} years
        - Notice Period     : {state['candidate'].get('noticePeriod', '')}
        - Expected Salary   : {state['candidate'].get('expectedSalary', '')}

        Resume Content:
        {state['candidate'].get('resumeText', '')}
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
