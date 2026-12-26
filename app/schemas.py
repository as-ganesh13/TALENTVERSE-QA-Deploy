from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


Role = Literal["owner", "agent", "requester"]
Status = Literal["pending", "open", "closed"]
ReviewerRole = Literal["recruiter", "viewer"]


class ApplicationCreate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    application_id: str = Field(min_length=1, max_length=100)
    role: Role
    status: Status
    submitted_date: str = Field(min_length=1, max_length=100)
    reviewer_role: ReviewerRole


class StatusUpdate(BaseModel):
    model_config = ConfigDict(
        extra="forbid",
        str_strip_whitespace=True
    )

    status: Status
