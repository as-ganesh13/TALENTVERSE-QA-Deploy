import csv
import sqlite3
from pathlib import Path

ALLOWED_ROLES = {"owner", "agent", "requester"}
ALLOWED_STATUSES = {"pending", "open", "closed"}
ALLOWED_REVIEWERS = {"recruiter", "viewer"}


def get_connection(database_path: Path) -> sqlite3.Connection:
    connection = sqlite3.connect(str(database_path))
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database(
    database_path: Path,
    seed_csv_path: Path
) -> None:

    database_path.parent.mkdir(parents=True, exist_ok=True)

    connection = get_connection(database_path)

    try:
        connection.execute("""
            CREATE TABLE IF NOT EXISTS applications (
                application_id TEXT PRIMARY KEY,
                role TEXT NOT NULL
                    CHECK(role IN ('owner', 'agent', 'requester')),
                status TEXT NOT NULL
                    CHECK(status IN ('pending', 'open', 'closed')),
                submitted_date TEXT NOT NULL,
                reviewer_role TEXT NOT NULL
                    CHECK(reviewer_role IN ('recruiter', 'viewer'))
            )
        """)

        if seed_csv_path.exists():
            with open(
                seed_csv_path,
                "r",
                encoding="utf-8-sig",
                newline=""
            ) as csv_file:

                reader = csv.DictReader(csv_file)

                required_fields = {
                    "application_id",
                    "role",
                    "status",
                    "submitted_date",
                    "reviewer_role"
                }

                if not required_fields.issubset(set(reader.fieldnames or [])):
                    raise ValueError("Seed CSV is missing required fields.")

                for row in reader:
                    if not all(
                        row.get(field) and row[field].strip()
                        for field in required_fields
                    ):
                        raise ValueError(
                            "Seed CSV contains a missing required value."
                        )

                    if row["role"] not in ALLOWED_ROLES:
                        raise ValueError("Invalid role in seed CSV.")

                    if row["status"] not in ALLOWED_STATUSES:
                        raise ValueError("Invalid status in seed CSV.")

                    if row["reviewer_role"] not in ALLOWED_REVIEWERS:
                        raise ValueError("Invalid reviewer role in seed CSV.")

                    connection.execute("""
                        INSERT OR IGNORE INTO applications (
                            application_id,
                            role,
                            status,
                            submitted_date,
                            reviewer_role
                        )
                        VALUES (?, ?, ?, ?, ?)
                    """, (
                        row["application_id"],
                        row["role"],
                        row["status"],
                        row["submitted_date"],
                        row["reviewer_role"]
                    ))

        connection.commit()

    except Exception:
        connection.rollback()
        raise

    finally:
        connection.close()
