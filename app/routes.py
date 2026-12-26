import sqlite3
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status

from app.database import get_connection
from app.schemas import ApplicationCreate, StatusUpdate
from app.security import get_current_user, require_recruiter


ALLOWED_TRANSITIONS = {
    "pending": {"open"},
    "open": {"closed"},
    "closed": set()
}


def create_router(database_path: Path):
    router = APIRouter(prefix="/api", tags=["Applications"])

    @router.post(
        "/applications",
        status_code=status.HTTP_201_CREATED
    )
    def create_application(
        payload: ApplicationCreate,
        current_user: dict = Depends(require_recruiter)
    ):
        connection = get_connection(database_path)

        try:
            connection.execute(
                """
                INSERT INTO applications (
                    application_id, role, status,
                    submitted_date, reviewer_role
                )
                VALUES (?, ?, ?, ?, ?)
                """,
                (
                    payload.application_id,
                    payload.role,
                    payload.status,
                    payload.submitted_date,
                    payload.reviewer_role
                )
            )

            connection.commit()

            return {
                "message": "Application created successfully",
                "application": payload.model_dump()
            }

        except sqlite3.IntegrityError:
            connection.rollback()

            raise HTTPException(
                status_code=409,
                detail="Application ID already exists or violates a database constraint."
            )

        finally:
            connection.close()

    @router.get("/applications")
    def list_applications(
        current_user: dict = Depends(get_current_user)
    ):
        connection = get_connection(database_path)

        try:
            rows = connection.execute(
                """
                SELECT application_id, role, status,
                       submitted_date, reviewer_role
                FROM applications
                ORDER BY application_id
                """
            ).fetchall()

            applications = [dict(row) for row in rows]

            return {
                "count": len(applications),
                "applications": applications
            }

        finally:
            connection.close()

    @router.patch("/applications/{application_id}/status")
    def update_application_status(
        application_id: str,
        payload: StatusUpdate,
        current_user: dict = Depends(require_recruiter)
    ):
        connection = get_connection(database_path)

        try:
            existing = connection.execute(
                """
                SELECT *
                FROM applications
                WHERE application_id = ?
                """,
                (application_id,)
            ).fetchone()

            if existing is None:
                raise HTTPException(
                    status_code=404,
                    detail="Application not found."
                )

            current_status = existing["status"]
            requested_status = payload.status

            allowed = ALLOWED_TRANSITIONS.get(current_status, set())

            if requested_status not in allowed:
                raise HTTPException(
                    status_code=409,
                    detail=(
                        f"Invalid status transition: "
                        f"{current_status} to {requested_status}."
                    )
                )

            connection.execute(
                """
                UPDATE applications
                SET status = ?
                WHERE application_id = ?
                """,
                (requested_status, application_id)
            )

            connection.commit()

            updated = connection.execute(
                """
                SELECT application_id, role, status,
                       submitted_date, reviewer_role
                FROM applications
                WHERE application_id = ?
                """,
                (application_id,)
            ).fetchone()

            return {
                "message": "Application status updated successfully",
                "application": dict(updated)
            }

        except Exception:
            connection.rollback()
            raise

        finally:
            connection.close()

    return router
