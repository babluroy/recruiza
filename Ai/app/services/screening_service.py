from typing import List, Tuple
from app.schemas.screening import ScreeningRequest, ScreeningResponse


# dummy funciton
class ScreeningService:
    @staticmethod
    def screen_candidate(data: ScreeningRequest) -> ScreeningResponse:
        resume_lower = data.resume_text.lower()
        matched: List[str] = []
        missing: List[str] = []

        if data.job_requirements:
            for req in data.job_requirements:
                if req.strip().lower() in resume_lower:
                    matched.append(req)
                else:
                    missing.append(req)
            score = round((len(matched) / len(data.job_requirements)) * 100, 2)
        else:
            score = 100.0

        if score >= 75.0:
            recommendation = "RECOMMENDED"
            summary = f"Strong fit for {data.job_title} with {len(matched)} matching qualifications."
        elif score >= 50.0:
            recommendation = "UNDER_REVIEW"
            summary = f"Moderate fit for {data.job_title}. Further review suggested for missing criteria: {', '.join(missing)}."
        else:
            recommendation = "REJECTED"
            summary = f"Candidate does not meet baseline requirements for {data.job_title}."

        return ScreeningResponse(
            candidate_id=data.candidate_id,
            job_id=data.job_id,
            match_score=score,
            matched_skills=matched,
            missing_skills=missing,
            recommendation=recommendation,
            summary=summary,
        )


screening_service = ScreeningService()
