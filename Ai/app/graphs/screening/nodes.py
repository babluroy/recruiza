from app.graphs.screening.state import *
from langchain_openai import ChatOpenAI
from dotenv import load_dotenv
from langgraph.graph import StateGraph, START, END
import os

load_dotenv()

llm = ChatOpenAI(
    model_name = "gpt-4.1-mini",
    temperature= 0.2,
    api_key=os.getenv("OPENAI_API_KEY")
)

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

# node 2 : evaluate candidate based on job requirements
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
        - Skills            : {", ".join(state['candidate']['skills'])}
        - Experience        : {state['candidate']['experienceYears']} years
        - Notice Period     : {state['candidate']['noticePeriod']}
        - Expected Salary   : {state['candidate']['expectedSalary']}

        Resume Summary:
        {state['candidate']['resumeText']}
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
builder.add_node("evaluateCandidate", evaluateCandidate)

builder.add_edge(START, "extractRequirements")
# nodes should be in order of execution
builder.add_edge("extractRequirements", "evaluateCandidate")
builder.add_edge("evaluateCandidate", END)

screening_graph = builder.compile()

