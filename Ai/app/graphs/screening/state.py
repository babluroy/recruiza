from __future__ import annotations
from typing import Any, Literal, TypedDict


# recruiter job post state
class RecruiterState(TypedDict, total=False):
    jobPostId: Any
    jobTitle: str
    jobDescription: str
    jobDes: str
    skills: str
    minExperienceYears: float
    noticePeriod: str
    salaryRange: str
    location: str


# job requirements - extracted from job description
class JobRequirements(TypedDict):
    skills: list[str]
    minExperienceYears: float
    noticePeriod: str
    salaryRange: str
    location: str


# candidate info
class CandidateState(TypedDict, total=False):
    id: Any
    name: str
    email: str
    phone: str
    resumeUrl: str
    resumeText: str
    skills: list[str]
    experienceYears: float
    noticePeriod: str
    expectedSalary: str
    currentSalary: str
    currentCity: str
    portfolioUrl: str
    linkedinUrl: str


# candidate evaluation
class CandidateEvaluation(TypedDict):
    aiScreeningSummary: str
    status: Literal["ai_rejected", "ai_accepted", "manual_review_needed"]
    aiMatchScore: float
    matchedSkills: list[str]
    missingSkills: list[str]


class ScreeningOverallState(TypedDict, total=False):
    # Inputs to the graph
    recruiter: RecruiterState
    candidate: CandidateState

    # Outputs of the graph
    jobRequirements: JobRequirements
    candidateEvaluation: CandidateEvaluation
