import json
import os
import sqlite3
from contextlib import asynccontextmanager, closing
from pathlib import Path
from typing import Any, AsyncGenerator, Callable

from dotenv import load_dotenv
from fastapi import FastAPI, File, HTTPException, UploadFile, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from starlette.concurrency import run_in_threadpool

from .models import AnalysisResult, HistoryItem, VoiceComparisonResult
from .schemas import AnalysisResponse, HistoryResponse, VoiceComparisonResponse
from .services import analyze_audio, compare_voices as compare_voice_files

BACKEND_DIR = Path(__file__).resolve().parents[1]
load_dotenv(BACKEND_DIR / ".env")

database_path = Path(os.getenv("DATABASE_PATH", "voxshield.db"))
if not database_path.is_absolute():
    database_path = BACKEND_DIR / database_path


def create_database_connection() -> sqlite3.Connection:
    connection = sqlite3.connect(database_path, timeout=30)
    connection.row_factory = sqlite3.Row
    return connection


def initialize_database() -> None:
    database_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(create_database_connection()) as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS analyses (
                id TEXT PRIMARY KEY,
                filename TEXT NOT NULL,
                created_at TEXT NOT NULL,
                result_json TEXT NOT NULL
            );
            CREATE TABLE IF NOT EXISTS comparisons (
                id TEXT PRIMARY KEY,
                reference_file_name TEXT NOT NULL,
                test_file_name TEXT NOT NULL,
                created_at TEXT NOT NULL,
                result_json TEXT NOT NULL
            );
            CREATE INDEX IF NOT EXISTS analyses_created_at_idx
                ON analyses (created_at DESC);
            CREATE INDEX IF NOT EXISTS comparisons_created_at_idx
                ON comparisons (created_at DESC);
            """
        )
        connection.commit()


def check_database() -> None:
    with closing(create_database_connection()) as connection:
        connection.execute("SELECT 1").fetchone()


@asynccontextmanager
async def lifespan(_: FastAPI) -> AsyncGenerator[None, None]:
    await run_in_threadpool(initialize_database)
    yield


app = FastAPI(title="VOXSHIELD API", version="1.0.0", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS",
            "http://localhost:3000,http://127.0.0.1:3000",
        ).split(",")
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


async def execute_database_operation(
    operation: Callable[[], Any],
    error_context: str,
) -> Any:
    try:
        return await run_in_threadpool(operation)
    except sqlite3.Error as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"{error_context}: {error}",
        ) from error


def save_analysis(result: AnalysisResult) -> None:
    with closing(create_database_connection()) as connection:
        connection.execute(
            """
            INSERT INTO analyses (id, filename, created_at, result_json)
            VALUES (?, ?, ?, ?)
            """,
            (
                result.id,
                result.filename,
                result.created_at,
                json.dumps(result.model_dump(mode="json")),
            ),
        )
        connection.commit()


def save_comparison(result: VoiceComparisonResult) -> None:
    with closing(create_database_connection()) as connection:
        connection.execute(
            """
            INSERT INTO comparisons (
                id, reference_file_name, test_file_name, created_at, result_json
            )
            VALUES (?, ?, ?, ?, ?)
            """,
            (
                result.id,
                result.reference_filename,
                result.test_filename,
                result.created_at,
                json.dumps(result.model_dump(mode="json")),
            ),
        )
        connection.commit()


def read_history() -> list[HistoryItem]:
    with closing(create_database_connection()) as connection:
        analyses = connection.execute(
            "SELECT id, filename, created_at, result_json FROM analyses"
        ).fetchall()
        comparisons = connection.execute(
            """
            SELECT id, reference_file_name, test_file_name, created_at, result_json
            FROM comparisons
            """
        ).fetchall()

    items = [
        HistoryItem(
            id=row["id"],
            type="analysis",
            filename=row["filename"],
            created_at=row["created_at"],
            result=json.loads(row["result_json"]),
        )
        for row in analyses
    ]
    items.extend(
        HistoryItem(
            id=row["id"],
            type="comparison",
            filename=f"{row['reference_file_name']} vs {row['test_file_name']}",
            created_at=row["created_at"],
            result=json.loads(row["result_json"]),
        )
        for row in comparisons
    )
    return sorted(items, key=lambda item: item.created_at, reverse=True)


def read_result(table: str, result_id: str) -> dict[str, Any] | None:
    if table not in {"analyses", "comparisons"}:
        raise ValueError(f"Unsupported result table: {table}")

    with closing(create_database_connection()) as connection:
        row = connection.execute(
            f"SELECT result_json FROM {table} WHERE id = ?",
            (result_id,),
        ).fetchone()
    return json.loads(row["result_json"]) if row else None


async def run_audio_analysis(file: UploadFile) -> AnalysisResult:
    try:
        result = await analyze_audio(file.file, file.filename)
    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error processing audio: {error}",
        ) from error

    await execute_database_operation(
        lambda: save_analysis(result),
        "Could not save analysis",
    )
    return result


async def run_voice_comparison(
    reference_file: UploadFile,
    test_file: UploadFile,
) -> VoiceComparisonResult:
    try:
        result = await compare_voice_files(
            reference_file.file,
            test_file.file,
            reference_file.filename,
            test_file.filename,
        )
    except Exception as error:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Error comparing voices: {error}",
        ) from error

    await execute_database_operation(
        lambda: save_comparison(result),
        "Could not save voice comparison",
    )
    return result


@app.get("/health")
async def health_check():
    await execute_database_operation(
        check_database,
        "SQLite health check failed",
    )
    return {"status": "healthy", "database": "sqlite"}


@app.post("/api/analyse", response_model=AnalysisResponse)
async def analyse_audio(file: UploadFile = File(...)):
    allowed_types = {
        "audio/wav",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/m4a",
        "audio/x-m4a",
    }
    if file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported file type. Please upload WAV, MP3, or M4A files.",
        )
    if file.size and file.size > 50 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="File too large. Maximum size is 50MB.",
        )
    return await run_audio_analysis(file)


@app.post("/api/compare", response_model=VoiceComparisonResponse)
async def compare_voices(
    reference_file: UploadFile = File(...),
    test_file: UploadFile = File(...),
):
    allowed_types = {
        "audio/wav",
        "audio/x-wav",
        "audio/mpeg",
        "audio/mp3",
        "audio/mp4",
        "audio/m4a",
        "audio/x-m4a",
    }
    if reference_file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported reference file type.",
        )
    if test_file.content_type not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
            detail="Unsupported test file type.",
        )
    if (
        (reference_file.size and reference_file.size > 50 * 1024 * 1024)
        or (test_file.size and test_file.size > 50 * 1024 * 1024)
    ):
        raise HTTPException(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            detail="Files too large. Maximum size is 50MB each.",
        )
    return await run_voice_comparison(reference_file, test_file)


@app.get("/api/history", response_model=HistoryResponse)
async def get_history():
    items = await execute_database_operation(read_history, "Could not load history")
    return {"data": items, "error": None}


@app.get("/api/analyse/{analysis_id}", response_model=AnalysisResponse)
async def get_analysis_by_id(analysis_id: str):
    result = await execute_database_operation(
        lambda: read_result("analyses", analysis_id),
        "Could not load analysis",
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return result


@app.get("/api/comparison/{comparison_id}", response_model=VoiceComparisonResponse)
async def get_comparison_by_id(comparison_id: str):
    result = await execute_database_operation(
        lambda: read_result("comparisons", comparison_id),
        "Could not load comparison",
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comparison not found")
    return result


@app.get("/api/report/analysis/{analysis_id}")
async def download_analysis_report(analysis_id: str):
    result = await execute_database_operation(
        lambda: read_result("analyses", analysis_id),
        "Could not load analysis report",
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Analysis not found")
    return JSONResponse(
        content=result,
        headers={
            "Content-Disposition": f'attachment; filename="analysis_report_{analysis_id}.json"'
        },
    )


@app.get("/api/report/comparison/{comparison_id}")
async def download_comparison_report(comparison_id: str):
    result = await execute_database_operation(
        lambda: read_result("comparisons", comparison_id),
        "Could not load comparison report",
    )
    if result is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Comparison not found")
    return JSONResponse(
        content=result,
        headers={
            "Content-Disposition": f'attachment; filename="comparison_report_{comparison_id}.json"'
        },
    )


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        app,
        host=os.getenv("HOST", "127.0.0.1"),
        port=int(os.getenv("PORT", 8000)),
    )
