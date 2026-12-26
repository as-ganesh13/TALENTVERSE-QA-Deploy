import hmac
import os

from fastapi import APIRouter, HTTPException, status
from pydantic import BaseModel, ConfigDict, Field


auth_router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)

    username: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=1, max_length=200)


@auth_router.post("/login")
def login(payload: LoginRequest):

    recruiter_username = os.getenv("DEMO_RECRUITER_USERNAME", "")
    recruiter_password = os.getenv("DEMO_RECRUITER_PASSWORD", "")
    recruiter_token = os.getenv("TALENTVERSE_RECRUITER_TOKEN", "")

    viewer_username = os.getenv("DEMO_VIEWER_USERNAME", "")
    viewer_password = os.getenv("DEMO_VIEWER_PASSWORD", "")
    viewer_token = os.getenv("TALENTVERSE_VIEWER_TOKEN", "")

    if not all([
        recruiter_username,
        recruiter_password,
        recruiter_token,
        viewer_username,
        viewer_password,
        viewer_token
    ]):
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Demo authentication is not configured."
        )

    recruiter_match = (
        hmac.compare_digest(payload.username, recruiter_username)
        and hmac.compare_digest(payload.password, recruiter_password)
    )

    viewer_match = (
        hmac.compare_digest(payload.username, viewer_username)
        and hmac.compare_digest(payload.password, viewer_password)
    )

    if recruiter_match:
        return {
            "message": "Recruiter login successful",
            "access_token": recruiter_token,
            "token_type": "bearer",
            "role": "recruiter"
        }

    if viewer_match:
        return {
            "message": "Viewer login successful",
            "access_token": viewer_token,
            "token_type": "bearer",
            "role": "viewer"
        }

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid username or password."
    )
