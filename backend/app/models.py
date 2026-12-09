from typing import List, Optional, Dict, Any
from datetime import datetime
from pydantic import BaseModel, Field

class AnalysisResult(BaseModel):
    id: str
    filename: str
    created_at: str
    synthetic_probability: float
    genuine_probability: float
    uncertainty: float
    verdict: str
    model_version: str
    processing_time_ms: int
    audio_duration_seconds: float
    file_size_bytes: int

class VoiceComparisonResult(BaseModel):
    id: str
    reference_filename: str
    test_filename: str
    created_at: str
    similarity_score: float
    confidence: float
    verdict: str
    model_version: str
    processing_time_ms: int

class HistoryItem(BaseModel):
    id: str
    type: str
    filename: str
    created_at: str
    result: Dict[str, Any]

class ReportResponse(BaseModel):
    report_url: str
    filename: str