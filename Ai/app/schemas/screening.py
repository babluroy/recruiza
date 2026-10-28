from typing import List, Optional
from pydantic import BaseModel, Field


class ScreeningRequest(BaseModel):
    candidate_id: str = Field(..., description="Unique candidate identifier")
    job_id: str = Field(..., description="Unique job identifier")
    job_title: str = Field(..., description="Target job title")
    job_requirements: List[str] = Field(default_factory=list, description="Required candidate skills/qualifications")
    resume_text: str = Field(..., description="Candidate resume text / content")


class ScreeningResponse(BaseModel):
    candidate_id: str
    job_id: str
    match_score: float = Field(..., ge=0.0, le=100.0, description="Match score out of 100")
    matched_skills: List[str]
    missing_skills: List[str]
    recommendation: str = Field(..., description="'RECOMMENDED', 'UNDER_REVIEW', or 'REJECTED'")
    summary: str
