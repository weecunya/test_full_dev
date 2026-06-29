from datetime import datetime
from enum import Enum

from pydantic import BaseModel, ConfigDict, Field


class ApplicationStatus(str, Enum):
    new = "new"
    in_progress = "in_progress"
    done = "done"


class ApplicationPriority(str, Enum):
    low = "low"
    normal = "normal"
    high = "high"


class ApplicationCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=120)
    description: str | None = Field(None, max_length=1000)
    status: ApplicationStatus = ApplicationStatus.new
    priority: ApplicationPriority = ApplicationPriority.normal


class ApplicationUpdate(BaseModel):
    title: str | None = Field(None, min_length=3, max_length=120)
    description: str | None = Field(None, max_length=1000)
    status: ApplicationStatus | None = None
    priority: ApplicationPriority | None = None


class ApplicationRead(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    title: str
    description: str | None
    status: ApplicationStatus
    priority: ApplicationPriority
    created_at: datetime
    updated_at: datetime


class ApplicationListResponse(BaseModel):
    items: list[ApplicationRead]
    total: int
    limit: int
    offset: int


class LoginRequest(BaseModel):
    username: str
    password: str


class TokenResponse(BaseModel):
    token: str
    token_type: str = "bearer"
