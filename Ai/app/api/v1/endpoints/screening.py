from fastapi import APIRouter, status
from app.schemas.screening import ScreeningRequest, ScreeningResponse
from app.services.screening_service import screening_service
from openai import OpenAI
from agents import Agent, Runner
from typing import TypedDict, Literal


router = APIRouter()

#  flow -> 
# 1. Requiremtns from the post
# 2. Search the resume 
# 3. ask for gpt to check for skill match  
# 4. check for experience 
# 5. generate summary 
# 6. give score
# 7. generate feedback 
# 7. Shortlist / Reject 


@router.post("/screen", response_model=ScreeningResponse, status_code=status.HTTP_200_OK)
async def screen_candidate(request: ScreeningRequest) -> ScreeningResponse:
    return screening_service.screen_candidate(request)
