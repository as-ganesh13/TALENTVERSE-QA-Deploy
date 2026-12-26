# TALENTVERSE — QA Report

**Assignment:** Task 04 — Test and deploy demo  
**Prepared:** 25 December 2026  
**Project:** TALENTVERSE Recruiter Dashboard  
**Environment:** Local demo / synthetic practice data

## 1. Objective

Test the simulated recruitment portal before demo deployment. The main focus is validating input handling, application status transitions, authentication, and role-based access.

This is a fictional practice project. No real recruitment records or production systems are used.

## 2. Tools and Environment

- Operating system: Windows
- Runtime: Python 3.14.10
- Backend: FastAPI
- Database: SQLite
- Automated testing: Pytest and FastAPI TestClient
- HTTP testing: HTTPX
- Frontend: HTML, CSS and JavaScript
- Local demo address: http://127.0.0.1:8000

## 3. Input and Original-to-Output Workflow

The supplied `practice-data.csv` contains 24 records and five fields:

- `application_id`
- `role`
- `status`
- `submitted_date`
- `reviewer_role`

The original input is preserved in `data/original/`. A separate working copy is stored in `data/working/`.

The application uses `task02-api-seed.csv` as its database seed. A comparison with the supplied practice data showed zero differences across the records and fields checked.

The original data has not been silently rewritten. Some `submitted_date` entries contain placeholder-style text rather than date values. These values were retained rather than replaced with invented dates.

Additional invalid inputs and authentication test values are synthetic examples used for validation.

## 4. Authentication and Authorization Assumptions

The demo uses two roles:

| Role | Permissions |
|---|---|
| Recruiter | View applications, create applications and update permitted statuses |
| Viewer | View applications only |

Unauthenticated API requests are rejected. A viewer attempting a recruiter-only operation receives HTTP 403.

Demo credentials and bearer tokens are configured locally through environment variables in `.env`. That file must remain private and excluded from Git. `.env.example` contains placeholders and is safe to use as a configuration reference.

## 5. Application Status Transition Rules

The following transition rules are demo assumptions for this project:

| Current status | Requested status | Expected result |
|---|---|---|
| pending | open | Allowed |
| open | closed | Allowed |
| pending | closed | Rejected |
| open | pending | Rejected |
| closed | open | Rejected |

A closed application is treated as terminal in this demo. Invalid transitions return HTTP 409 Conflict.

These rules are project assumptions; they were not prescribed as a specific transition matrix in the supplied task brief.

## 6. Automated Test Results

The complete automated test suite was executed using:

`python -m pytest -v .\tests`

**Result: 17 passed, 0 failed.**

One non-blocking Starlette deprecation warning was reported concerning HTTPX integration with Starlette TestClient. It did not cause a test failure.

## 7. Validation Cases

The detailed validation record is available in `validation/validation-results.csv`.

| ID | Validation case | Expected result | Observed result | Status |
|---|---|---|---|---|
| T01 | Normal input | HTTP 200 and 24 records | Dashboard loaded; authenticated request returned 24 records | PASS |
| T02 | Missing required input | HTTP 422 | Incomplete request returned HTTP 422 | PASS |
| T03 | Unsupported status value | HTTP 422 | Status `hired` was rejected | PASS |
| T04 | Unauthenticated access | HTTP 401 | Request without token was rejected | PASS |
| T05 | Viewer attempts update | HTTP 403 | Viewer update request was rejected | PASS |
| T06 | pending to closed | HTTP 409 | Invalid transition was rejected | PASS |
| T07 | open to pending | HTTP 409 | Reverse transition was rejected | PASS |
| T08 | closed to open | HTTP 409 | Reopening was rejected | PASS |
| T09 | Recruiter changes pending to open | HTTP 200 | Valid transition succeeded in an isolated test database | PASS |
| T10 | Invalid bearer token | HTTP 401 | Invalid token was rejected | PASS |

**Evidence files:**
- `validation/test-execution-log.txt`
- `validation/validation-results.csv`
- `tests/test_dashboard.py`
- `tests/test_security.py`

## 8. Reproduction Steps

Run the following commands from the project root:

1. Start the local application:

   `.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload`

2. Open the demo:

   `http://127.0.0.1:8000`

3. Sign in using a demo account configured in the local `.env` file.

4. Test the API using:

   `http://127.0.0.1:8000/docs`

5. Run the automated tests in a separate terminal:

   `.\.venv\Scripts\python.exe -m pytest -v .\tests`

Do not add actual passwords or tokens to this report, screenshots, or the Git repository.

## 9. Limitations and Security Notes

- This is a demonstration authentication system, not a production identity provider.
- Bearer tokens are configured through environment variables and do not have an automatic expiry or refresh workflow.
- The demo does not implement enterprise SSO, multi-factor authentication, or a complete password-management lifecycle.
- Browser session storage can be exposed to scripts running on the same origin; production deployment requires stronger frontend security controls.
- A public deployment must use HTTPS and secure environment-variable configuration.
- SQLite data stored on a temporary hosting filesystem may not persist across restarts or redeployments.
- The supplied practice data contains placeholder-style date values; these have been retained rather than guessed or corrected.
- No real candidate information, production accounts, or confidential records are used.

## 10. Deployment Status

Local application and automated QA checks have been completed successfully.

**Public demo deployment is still pending.** The deployment URL and final deployment verification should be added here after the hosted demo is available and tested.

## 11. Conclusion

The local demo passed all 17 automated tests. The validation record contains 10 passing cases covering normal input, invalid input, authentication, authorization, and application status transitions.

The original practice input has been preserved, working files are separate, and the assumptions and limitations are documented. The project is ready for the next stage: demo deployment and hosted verification.
