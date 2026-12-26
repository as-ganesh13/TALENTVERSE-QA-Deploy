# TALENTVERSE — QA Tested Recruiter Dashboard

**Assignment:** SWYNEX Technologies Full Stack Development Internship — Task 04

## Overview

TALENTVERSE is a simulated recruitment management dashboard. This Task 04 version adds authentication, role-based access control, application status validation, and quality assurance testing.

## Features

- Recruiter and Viewer login
- Role-based access permissions
- Application dashboard with synthetic data
- Application status transition validation
- Input validation and error handling
- Automated API and security tests
- QA report and validation evidence

## Technology Stack

- Frontend: HTML, CSS, JavaScript
- Backend: Python, FastAPI
- Database: SQLite
- Testing: Pytest, HTTPX, FastAPI TestClient

## Project Setup

### 1. Clone the repository

```powershell
git clone YOUR_GITHUB_REPOSITORY_URL
cd TALENTVERSE-QA-Deploy
```

### 2. Create and activate the virtual environment

```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```

### 3. Install dependencies

```powershell
python -m pip install fastapi uvicorn python-dotenv pytest httpx
```

### 4. Configure environment variables

Create a local `.env` file using `.env.example` as a reference.

Configure the required demo Recruiter and Viewer credentials and authentication tokens.

Never commit `.env` or share its secrets publicly.

### 5. Run the application

```powershell
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Open: http://127.0.0.1:8000

## Testing

Run the automated test suite:

```powershell
python -m pytest -v .\tests
```

**Verified result:** 17 tests passed.

## QA Validation

The project includes validation for:

- Valid application input
- Missing required input
- Invalid application status
- Unauthenticated access
- Viewer access restrictions
- Invalid status transitions
- Valid Recruiter status updates
- Invalid authentication tokens

Detailed results:

- `docs/QA-report.md`
- `validation/validation-results.csv`
- `validation/test-execution-log.txt`

## Demo Workflow Assumptions

The demo uses synthetic recruitment data.

- Recruiter: Can view applications and update application statuses.
- Viewer: Can view applications but cannot update statuses.

Allowed status transitions:

- Pending → Open
- Open → Closed
- Closed → No further transition

These are demonstration assumptions, not universal recruitment rules.

## Data Handling

- Original practice data is preserved in `data/original/`.
- Working data is stored separately in `data/working/`.
- The practice dataset contains 24 synthetic application records.
- No real candidate information is intended to be used.

## Limitations

- This is a demonstration application, not a production recruitment system.
- Authentication credentials are configured for local demonstration.
- SQLite is used for the demo database.
- Status transition rules are project assumptions.
- Production security and deployment hardening are outside this demo's scope.

## Disclaimer

This project was developed for the SWYNEX Technologies Full Stack Development Internship — Task 04 as a QA-tested recruitment dashboard demonstration.