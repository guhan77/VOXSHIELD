from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional, List
import uuid

class AnalysisRequest(BaseModel):
    file: bytes

class AnalysisResponse(BaseModel):
    id: str
    filename: str
    created_at: datetime
    synthetic_probability: float
    genuine_probability: float
    uncertainty: float
    verdict: str  # 'genuine' | 'synthetic' | 'uncertain'
    model_version: str
    processing_time_ms: int
    audio_duration_seconds: float
    file_size_bytes: int

class VoiceComparisonRequest(BaseModel):
    reference_file: bytes
    test_file: bytes

class VoiceComparisonResponse(BaseModel):
    id: str
    reference_filename: str
    test_filename: str
    created_at: datetime
    similarity_score: float
    confidence: float
    verdict: str  # 'same_speaker' | 'different_speaker' | 'uncertain'
    model_version: str
    processing_time_ms: int

class HistoryItem(BaseModel):
    id: str
    type: str  # 'analysis' | 'comparison'
    filename: str
    created_at: datetime
    result: dict  # Analysis data

class HistoryResponse(BaseModel):
    data: List[HistoryItem]
    error: Optional[str] = None

class ReportRequest(BaseModel):
    type: str  # 'analysis' | 'comparison'
    id: str