
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, ConfigDict


class QIPProjectCreate(BaseModel):
    project_title: str
    health_facility: str
    organization: Optional[str] = None

    problem_statement: Optional[str] = None
    smart_aim: Optional[str] = None

    target_population: Optional[str] = None
    project_lead: Optional[str] = None

    start_date: Optional[date] = None
    end_date: Optional[date] = None

    status: Optional[str] = "Planning"


class QIPProjectResponse(QIPProjectCreate):
    id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class ProblemAnalysisCreate(BaseModel):
    problem_statement: Optional[str] = None

    # 5 Whys Analysis
    why_1: Optional[str] = None
    why_2: Optional[str] = None
    why_3: Optional[str] = None
    why_4: Optional[str] = None
    why_5: Optional[str] = None

    # Fishbone Analysis
    people: Optional[str] = None
    process: Optional[str] = None
    equipment: Optional[str] = None
    materials: Optional[str] = None
    environment: Optional[str] = None
    measurement: Optional[str] = None

    # Analysis conclusions
    contributing_factors: Optional[str] = None
    root_causes: Optional[str] = None
    root_cause_records: Optional[str] = None


class ProblemAnalysisResponse(ProblemAnalysisCreate):
    id: int
    project_id: int
    created_at: Optional[datetime] = None
    updated_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)
class LiteratureBenchmarkItem(BaseModel):
    study: Optional[str] = None
    setting: Optional[str] = None
    rate: Optional[str] = None
    barriers: Optional[str] = None
    relevance: Optional[str] = None


class SmartAimCreate(BaseModel):
    problem_statement: Optional[str] = None
    indicator: Optional[str] = None
    population: Optional[str] = None
    baseline: Optional[str] = None
    target: Optional[str] = None
    start: Optional[str] = None
    end: Optional[str] = None
    literature: list[LiteratureBenchmarkItem] = []


# ==========================================
# AUTHENTICATION SCHEMAS
# ==========================================

class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


class UserResponse(BaseModel):
    id: int
    username: str
    role: str
    is_active: bool
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


class UserCreate(BaseModel):
    username: str
    password: str
    role: str = "Viewer"

