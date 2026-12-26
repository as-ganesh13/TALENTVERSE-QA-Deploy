from pathlib import Path

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.auth import auth_router
from app.database import initialize_database
from app.routes import create_router


BASE_DIR = Path(__file__).resolve().parent.parent

SEED_FILE = BASE_DIR / "data" / "working" / "task02-api-seed.csv"

RECRUITER_TOKEN = "test-recruiter-token"
VIEWER_TOKEN = "test-viewer-token"


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DEMO_RECRUITER_USERNAME", "recruiter")
    monkeypatch.setenv("DEMO_RECRUITER_PASSWORD", "test-recruiter-password")
    monkeypatch.setenv("TALENTVERSE_RECRUITER_TOKEN", RECRUITER_TOKEN)

    monkeypatch.setenv("DEMO_VIEWER_USERNAME", "viewer")
    monkeypatch.setenv("DEMO_VIEWER_PASSWORD", "test-viewer-password")
    monkeypatch.setenv("TALENTVERSE_VIEWER_TOKEN", VIEWER_TOKEN)

    database_path = tmp_path / "qa_test.db"

    initialize_database(database_path, SEED_FILE)

    test_app = FastAPI()
    test_app.include_router(auth_router)
    test_app.include_router(create_router(database_path))

    with TestClient(test_app) as test_client:
        yield test_client


def recruiter_headers():
    return {"Authorization": f"Bearer {RECRUITER_TOKEN}"}


def viewer_headers():
    return {"Authorization": f"Bearer {VIEWER_TOKEN}"}


def test_01_recruiter_login(client):
    response = client.post(
        "/api/auth/login",
        json={
            "username": "recruiter",
            "password": "test-recruiter-password"
        }
    )

    assert response.status_code == 200
    assert response.json()["role"] == "recruiter"


def test_02_viewer_login(client):
    response = client.post(
        "/api/auth/login",
        json={
            "username": "viewer",
            "password": "test-viewer-password"
        }
    )

    assert response.status_code == 200
    assert response.json()["role"] == "viewer"


def test_03_invalid_login(client):
    response = client.post(
        "/api/auth/login",
        json={
            "username": "recruiter",
            "password": "wrong-password"
        }
    )

    assert response.status_code == 401


def test_04_unauthenticated_access(client):
    response = client.get("/api/applications")

    assert response.status_code == 401


def test_05_viewer_can_read_applications(client):
    response = client.get(
        "/api/applications",
        headers=viewer_headers()
    )

    assert response.status_code == 200
    assert response.json()["count"] == 24


def test_06_viewer_cannot_update_status(client):
    response = client.patch(
        "/api/applications/APPLICATION-0001/status",
        headers=viewer_headers(),
        json={"status": "open"}
    )

    assert response.status_code == 403


def test_07_recruiter_can_update_valid_transition(client):
    response = client.patch(
        "/api/applications/APPLICATION-0001/status",
        headers=recruiter_headers(),
        json={"status": "open"}
    )

    assert response.status_code == 200
    assert response.json()["application"]["status"] == "open"


def test_08_recruiter_cannot_skip_status(client):
    response = client.patch(
        "/api/applications/APPLICATION-0001/status",
        headers=recruiter_headers(),
        json={"status": "closed"}
    )

    assert response.status_code == 409


def test_09_recruiter_cannot_reverse_status(client):
    response = client.patch(
        "/api/applications/APPLICATION-0011/status",
        headers=recruiter_headers(),
        json={"status": "pending"}
    )

    assert response.status_code == 409


def test_10_closed_application_cannot_reopen(client):
    response = client.patch(
        "/api/applications/APPLICATION-0004/status",
        headers=recruiter_headers(),
        json={"status": "open"}
    )

    assert response.status_code == 409


def test_11_invalid_token_is_rejected(client):
    response = client.get(
        "/api/applications",
        headers={"Authorization": "Bearer invalid-token"}
    )

    assert response.status_code == 401


def test_12_recruiter_can_close_open_application(client):
    response = client.patch(
        "/api/applications/APPLICATION-0011/status",
        headers=recruiter_headers(),
        json={"status": "closed"}
    )

    assert response.status_code == 200
    assert response.json()["application"]["status"] == "closed"
