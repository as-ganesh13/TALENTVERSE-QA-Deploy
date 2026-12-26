import hmac
import os

from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer


bearer_scheme = HTTPBearer(auto_error=False)


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme)
):
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
            headers={"WWW-Authenticate": "Bearer"}
        )

    token = credentials.credentials

    recruiter_token = os.getenv("TALENTVERSE_RECRUITER_TOKEN", "")
    viewer_token = os.getenv("TALENTVERSE_VIEWER_TOKEN", "")

    if recruiter_token and hmac.compare_digest(token, recruiter_token):
        return {"role": "recruiter"}

    if viewer_token and hmac.compare_digest(token, viewer_token):
        return {"role": "viewer"}

    raise HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail="Invalid authentication token.",
        headers={"WWW-Authenticate": "Bearer"}
    )


def require_recruiter(
    current_user: dict = Depends(get_current_user)
):
    if current_user["role"] != "recruiter":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Recruiter permission required."
        )

    return current_user
