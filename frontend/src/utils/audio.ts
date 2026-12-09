export const SUPPORTED_AUDIO_TYPES = [
  'audio/wav',
  'audio/x-wav',
  'audio/mpeg',
  'audio/mp3',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
]

export const MAX_FILE_SIZE = 50 * 1024 * 1024 // 50MB

export function isValidAudioFile(file: File): { valid: boolean; error?: string } {
  if (!SUPPORTED_AUDIO_TYPES.includes(file.type)) {
    return {
      valid: false,
      error: 'Unsupported file format. Please upload WAV, MP3, or M4A files.',
    }
  }

  if (file.size > MAX_FILE_SIZE) {
    return {
      valid: false,
      error: 'File too large. Maximum size is 50MB.',
    }
  }

  return { valid: true }
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function formatDuration(seconds: number): string {
  if (isNaN(seconds) || seconds < 0) return 'Unknown'
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}

export function createAudioPreview(file: File): string {
  return URL.createObjectURL(file)
}

export function revokeAudioPreview(url: string): void {
  URL.revokeObjectURL(url)
}

export async function getAudioDuration(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const audio = new Audio()
    audio.preload = 'metadata'
    audio.onloadedmetadata = () => {
      resolve(audio.duration)
      URL.revokeObjectURL(audio.src)
    }
    audio.onerror = () => {
      reject(new Error('Failed to load audio metadata'))
      URL.revokeObjectURL(audio.src)
    }
    audio.src = URL.createObjectURL(file)
  })
}