from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from fastapi.testclient import TestClient

from app.database import initialize_database
from app.routes import create_router


PROJECT_DIR = Path(__file__).resolve().parent.parent
STATIC_DIR = PROJECT_DIR / "static"
SEED_FILE = PROJECT_DIR / "data" / "working" / "task02-api-seed.csv"

RECRUITER_TOKEN = "test-dashboard-recruiter-token"


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("TALENTVERSE_RECRUITER_TOKEN", RECRUITER_TOKEN)
    monkeypatch.setenv("TALENTVERSE_VIEWER_TOKEN", "test-dashboard-viewer-token")

    database_path = tmp_path / "test_applications.db"

    initialize_database(database_path, SEED_FILE)

    test_app = FastAPI()
    test_app.include_router(create_router(database_path))

    test_app.mount(
        "/static",
        StaticFiles(directory=str(STATIC_DIR)),
        name="static"
    )

    @test_app.get("/")
    def dashboard():
        return FileResponse(STATIC_DIR / "index.html")

    with TestClient(test_app) as test_client:
        test_client.headers.update({
            "Authorization": f"Bearer {RECRUITER_TOKEN}"
        })
        yield test_client


def test_01_dashboard_and_assets(client):
    page = client.get("/")
    css = client.get("/static/css/styles.css")
    javascript = client.get("/static/js/app.js")

    assert page.status_code == 200
    assert "TALENTVERSE" in page.text
    assert css.status_code == 200
    assert javascript.status_code == 200


def test_02_normal_application_data(client):
    response = client.get("/api/applications")

    assert response.status_code == 200

    data = response.json()

    assert data["count"] == 24

    assert all(
        set(application.keys()) == {
            "application_id",
            "role",
            "status",
            "submitted_date",
            "reviewer_role"
        }
        for application in data["applications"]
    )


def test_03_missing_required_input(client):
    response = client.post(
        "/api/applications",
        json={"application_id": "APPLICATION-EMPTY"}
    )

    assert response.status_code == 422


def test_04_constraint_violation(client):
    response = client.post(
        "/api/applications",
        json={
            "application_id": "APPLICATION-INVALID",
            "role": "owner",
            "status": "hired",
            "submitted_date": "Submitted Date Test",
            "reviewer_role": "recruiter"
        }
    )

    assert response.status_code == 422


def test_05_recruiter_status_update(client):
    response = client.patch(
        "/api/applications/APPLICATION-0001/status",
        json={"status": "open"}
    )

    assert response.status_code == 200
    assert response.json()["application"]["status"] == "open"

    verification = client.get("/api/applications")

    application = next(
        item for item in verification.json()["applications"]
        if item["application_id"] == "APPLICATION-0001"
    )

    assert application["status"] == "open"
