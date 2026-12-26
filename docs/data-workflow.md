# TALENTVERSE – Data Workflow Documentation

## 1. Original Input

The supplied Task 03 input files are stored in data/original/.

- practice-data.csv
- data-dictionary.csv
- mock-input.json
- validation-template.csv

The practice dataset contains 24 synthetic application records with five fields.

## 2. Working Copies

The original practice CSV was copied to:

data/working/practice-data-working.csv

The approved Task 02 API seed was copied to:

data/working/task02-api-seed.csv

Both original project inputs remain unchanged.

## 3. Data Comparison

Task 03 practice data was compared against the Task 02 API seed.

Observed results:
- Task 03 records: 24
- Task 02 records: 24
- Differences found: 0

## 4. Database Initialization

The existing FastAPI database module was reused in the separate Task 03 project.

The SQLite database is initialized from the working API seed.

Database location:

data/working/applications.db

## 5. Dashboard Integration

The dashboard retrieves application records using:

GET /api/applications

Recruiters update application statuses using:

PATCH /api/applications/{application_id}/status

HTML provides the dashboard structure.
CSS provides the visual design.
JavaScript manages filtering, charts, application selection and status updates.

## 6. Dashboard Features

- Application status statistics.
- Interactive donut chart.
- Role distribution chart.
- Reviewer distribution chart.
- Search and filtering.
- Recruiter review panel.
- Live status updates.

All statistics are calculated from the application records.

## 7. Data Preservation

The following field names are preserved:

application_id
role
status
submitted_date
reviewer_role

Placeholder submitted_date values are displayed as supplied. No dates or candidate information are invented.

## 8. Validation

Automated tests are stored in tests/.

Validation results and test execution logs are stored in validation/.

The original input files are preserved.

## 9. Limitations

This is a local educational demonstration using synthetic recruitment data. It is not connected to real recruitment systems or production services.
