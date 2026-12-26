from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent.parent

# Load private local demo credentials.
load_dotenv(BASE_DIR / ".env")

from app.auth import auth_router
from app.database import initialize_database
from app.routes import create_router

STATIC_DIR = BASE_DIR / "static"

DATABASE_PATH = (
    BASE_DIR / "data" / "working" / "applications.db"
)

SEED_CSV_PATH = (
    BASE_DIR / "data" / "working" / "task02-api-seed.csv"
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    initialize_database(DATABASE_PATH, SEED_CSV_PATH)
    yield


app = FastAPI(
    title="TALENTVERSE - Security and QA Control Center",
    description="Secure recruitment demo for SWYNEX Task 04.",
    version="4.0.0",
    lifespan=lifespan
)

app.include_router(auth_router)
app.include_router(create_router(DATABASE_PATH))

app.mount(
    "/static",
    StaticFiles(directory=STATIC_DIR),
    name="static"
)


@app.get("/", include_in_schema=False)
def dashboard():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health", tags=["Health"])
def health_check():
    return {
        "message": "TALENTVERSE QA demo is running",
        "status": "healthy"
    }
