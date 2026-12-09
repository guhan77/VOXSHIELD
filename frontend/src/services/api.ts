import axios, { AxiosError, AxiosProgressEvent } from 'axios'
import type { AnalysisResult, VoiceComparisonResult, HistoryItem, ApiResponse, UploadProgress } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_URL || ''
const HISTORY_STORAGE_KEY = 'voxshield.history.v1'
const MAX_HISTORY_ITEMS = 100

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 300000, // 5 minutes for audio processing
})

// Request interceptor for auth (if needed later)
api.interceptors.request.use(
  (config) => {
    // Add auth token if available
    const token = localStorage.getItem('auth_token')
    if (token) {
      config.headers.Authorization = `Bearer ${token}`
    }
    return config
  },
  (error) => Promise.reject(error)
)

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.code === 'ECONNABORTED') {
      return Promise.reject(new Error('Request timed out. The server may be busy processing your audio.'))
    }
    if (!error.response) {
      return Promise.reject(new Error('Cannot connect to server. Please check your internet connection.'))
    }
    const message = error.response.data as { detail?: string; message?: string } | undefined
    return Promise.reject(new Error(message?.detail || message?.message || `Error: ${error.response.status}`))
  }
)

export const analyseAudio = async (
  file: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<ApiResponse<AnalysisResult>> => {
  const formData = new FormData()
  formData.append('file', file)

  try {
    const response = await api.post<AnalysisResult>('/api/analyse', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (progressEvent.total && onProgress) {
          onProgress({
            loaded: progressEvent.loaded,
            total: progressEvent.total,
            percentage: Math.round((progressEvent.loaded * 100) / progressEvent.total),
          })
        }
      },
    })
    saveHistoryItem({
      id: response.data.id,
      type: 'analysis',
      filename: response.data.filename,
      created_at: response.data.created_at,
      result: response.data,
    })
    return { data: response.data, error: null }
  } catch (error) {
    return handleError(error)
  }
}

export const compareVoices = async (
  referenceFile: File,
  testFile: File,
  onProgress?: (progress: UploadProgress) => void
): Promise<ApiResponse<VoiceComparisonResult>> => {
  const formData = new FormData()
  formData.append('reference_file', referenceFile)
  formData.append('test_file', testFile)

  try {
    const response = await api.post<VoiceComparisonResult>('/api/compare', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress: (progressEvent: AxiosProgressEvent) => {
        if (progressEvent.total && onProgress) {
          onProgress({
            loaded: progressEvent.loaded,
            total: progressEvent.total,
            percentage: Math.round((progressEvent.loaded * 100) / progressEvent.total),
          })
        }
      },
    })
    saveHistoryItem({
      id: response.data.id,
      type: 'comparison',
      filename: `${response.data.reference_filename} vs ${response.data.test_filename}`,
      created_at: response.data.created_at,
      result: response.data,
    })
    return { data: response.data, error: null }
  } catch (error) {
    return handleError(error)
  }
}

export const getHistory = async (): Promise<ApiResponse<HistoryItem[]>> => {
  try {
    return { data: readHistory(), error: null }
  } catch (error) {
    return handleError(error)
  }
}

export const getAnalysisById = async (id: string): Promise<ApiResponse<AnalysisResult>> => {
  try {
    const item = readHistory().find(
      (entry): entry is Extract<HistoryItem, { type: 'analysis' }> =>
        entry.id === id && entry.type === 'analysis'
    )
    return item
      ? { data: item.result, error: null }
      : { data: null, error: 'Analysis not found in this browser.' }
  } catch (error) {
    return handleError(error)
  }
}

export const getComparisonById = async (id: string): Promise<ApiResponse<VoiceComparisonResult>> => {
  try {
    const item = readHistory().find(
      (entry): entry is Extract<HistoryItem, { type: 'comparison' }> =>
        entry.id === id && entry.type === 'comparison'
    )
    return item
      ? { data: item.result, error: null }
      : { data: null, error: 'Comparison not found in this browser.' }
  } catch (error) {
    return handleError(error)
  }
}

export const downloadReport = async (id: string, type: 'analysis' | 'comparison'): Promise<ApiResponse<null>> => {
  try {
    const item = readHistory().find((entry) => entry.id === id && entry.type === type)
    if (!item) {
      return { data: null, error: 'Report not found in this browser.' }
    }
    const report = new Blob([JSON.stringify(item.result, null, 2)], { type: 'application/json' })
    const downloadUrl = URL.createObjectURL(report)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = `${type}_report_${id}.json`
    document.body.appendChild(link)
    link.click()
    link.remove()
    window.setTimeout(() => URL.revokeObjectURL(downloadUrl), 1000)
    return { data: null, error: null }
  } catch (error) {
    return handleError<null>(error)
  }
}

export const checkHealth = async (): Promise<boolean> => {
  try {
    await api.get('/health')
    return true
  } catch {
    return false
  }
}

function readHistory(): HistoryItem[] {
  const serialized = localStorage.getItem(HISTORY_STORAGE_KEY)
  if (!serialized) return []

  const items: unknown = JSON.parse(serialized)
  if (!Array.isArray(items) || !items.every(isHistoryItem)) {
    throw new Error('Saved history data is invalid. Clear this browser’s VOXSHIELD history and try again.')
  }
  return items
}

function isHistoryItem(value: unknown): value is HistoryItem {
  if (!isRecord(value) || !isRecord(value.result)) return false
  if (
    typeof value.id !== 'string'
    || typeof value.filename !== 'string'
    || typeof value.created_at !== 'string'
  ) {
    return false
  }

  if (value.type === 'analysis') {
    return (
      typeof value.result.id === 'string'
      && typeof value.result.filename === 'string'
      && typeof value.result.created_at === 'string'
      && typeof value.result.synthetic_probability === 'number'
      && typeof value.result.genuine_probability === 'number'
      && typeof value.result.uncertainty === 'number'
      && ['genuine', 'synthetic', 'uncertain'].includes(String(value.result.verdict))
      && typeof value.result.model_version === 'string'
      && typeof value.result.processing_time_ms === 'number'
      && typeof value.result.audio_duration_seconds === 'number'
      && typeof value.result.file_size_bytes === 'number'
    )
  }

  if (value.type === 'comparison') {
    return (
      typeof value.result.id === 'string'
      && typeof value.result.reference_filename === 'string'
      && typeof value.result.test_filename === 'string'
      && typeof value.result.created_at === 'string'
      && typeof value.result.similarity_score === 'number'
      && typeof value.result.confidence === 'number'
      && ['same_speaker', 'different_speaker', 'uncertain'].includes(String(value.result.verdict))
      && typeof value.result.model_version === 'string'
      && typeof value.result.processing_time_ms === 'number'
    )
  }

  return false
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function saveHistoryItem(item: HistoryItem): void {
  const history = readHistory().filter((savedItem) => savedItem.id !== item.id)
  localStorage.setItem(
    HISTORY_STORAGE_KEY,
    JSON.stringify([item, ...history].slice(0, MAX_HISTORY_ITEMS))
  )
}

function handleError<T>(error: unknown): ApiResponse<T> {
  if (axios.isAxiosError(error)) {
    if (error.code === 'ECONNABORTED') {
      return { data: null, error: 'Request timed out. The server may be busy processing your audio.' }
    }
    if (!error.response) {
      return { data: null, error: 'Cannot connect to server. Please check your internet connection.' }
    }
    const message = error.response.data as { detail?: string; message?: string } | undefined
    return { data: null, error: message?.detail || message?.message || `Error: ${error.response.status}` }
  }
  if (error instanceof Error) {
    return { data: null, error: error.message }
  }
  return { data: null, error: 'An unexpected error occurred' }
}

export default api