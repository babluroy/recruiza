from pydantic import BaseModel
from typing import Dict


class HealthResponse(BaseModel):
    status: str
    service: str
    environment: str
    version: str
    meta: Dict[str, str] = {}
