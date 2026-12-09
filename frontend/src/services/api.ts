import axios, { AxiosError, AxiosProgressEvent } from 'axios'
import type { AnalysisResult, VoiceComparisonResult, HistoryItem, ApiResponse, UploadProgress } from '../types'

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000'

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
    return { data: response.data, error: null }
  } catch (error) {
    return handleError(error)
  }
}

export const getHistory = async (): Promise<ApiResponse<HistoryItem[]>> => {
  try {
    const response = await api.get<ApiResponse<HistoryItem[]>>('/api/history')
    return { data: response.data.data, error: response.data.error }
  } catch (error) {
    return handleError(error)
  }
}

export const getAnalysisById = async (id: string): Promise<ApiResponse<AnalysisResult>> => {
  try {
    const response = await api.get<AnalysisResult>(`/api/analyse/${id}`)
    return { data: response.data, error: null }
  } catch (error) {
    return handleError(error)
  }
}

export const getComparisonById = async (id: string): Promise<ApiResponse<VoiceComparisonResult>> => {
  try {
    const response = await api.get<VoiceComparisonResult>(`/api/comparison/${id}`)
    return { data: response.data, error: null }
  } catch (error) {
    return handleError(error)
  }
}

export const downloadReport = async (id: string, type: 'analysis' | 'comparison'): Promise<ApiResponse<null>> => {
  try {
    const response = await api.get(`/api/report/${type}/${id}`, {
      responseType: 'blob',
    })
    const disposition = response.headers['content-disposition'] as string | undefined
    const filename = disposition?.match(/filename="?([^";]+)"?/)?.[1] || `${type}_report_${id}.json`
    const downloadUrl = URL.createObjectURL(response.data)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename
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