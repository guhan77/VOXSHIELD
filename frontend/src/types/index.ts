export interface AnalysisResult {
  id: string
  filename: string
  created_at: string
  synthetic_probability: number
  genuine_probability: number
  uncertainty: number
  verdict: 'genuine' | 'synthetic' | 'uncertain'
  model_version: string
  processing_time_ms: number
  audio_duration_seconds: number
  file_size_bytes: number
}

export interface VoiceComparisonResult {
  id: string
  reference_filename: string
  test_filename: string
  created_at: string
  similarity_score: number
  confidence: number
  verdict: 'same_speaker' | 'different_speaker' | 'uncertain'
  model_version: string
  processing_time_ms: number
}

interface HistoryItemBase {
  id: string
  filename: string
  created_at: string
}

export type HistoryItem =
  | (HistoryItemBase & { type: 'analysis'; result: AnalysisResult })
  | (HistoryItemBase & { type: 'comparison'; result: VoiceComparisonResult })

export interface ApiResponse<T> {
  data: T | null
  error: string | null
  message?: string
}

export interface UploadProgress {
  loaded: number
  total: number
  percentage: number
}

export type AnalysisStatus = 'idle' | 'uploading' | 'processing' | 'complete' | 'error'

export interface AudioFile {
  file: File
  previewUrl: string
  duration?: number
}