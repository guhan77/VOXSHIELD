import { useCallback, useRef, useState, DragEvent, ChangeEvent } from 'react'
import { Upload, X, FileAudio, Music, Loader2 } from 'lucide-react'
import { Button } from './Button'
import { Card } from './Card'
import { isValidAudioFile, createAudioPreview, revokeAudioPreview, formatFileSize, getAudioDuration } from '../../utils/audio'
import type { AudioFile } from '../../types'

export interface FileUploadProps {
  onFileSelect: (file: AudioFile | null) => void
  acceptedTypes?: string[]
  multiple?: false
  label?: string
  description?: string
  showPreview?: boolean
}

export const FileUpload = ({
  onFileSelect,
  acceptedTypes = ['audio/wav', 'audio/x-wav', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/m4a', 'audio/x-m4a'],
  label = 'Upload Audio File',
  description = 'Drag and drop or click to select a WAV, MP3, or M4A file (max 50MB)',
  showPreview = true,
}: FileUploadProps) => {
  const [dragActive, setDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<AudioFile | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)
  const [duration, setDuration] = useState<number | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleDrag = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }, [])

  const handleDrop = useCallback((e: DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0])
    }
  }, [])

  const handleFileSelect = useCallback((e: ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0])
    }
  }, [])

  const handleFile = async (file: File) => {
    setError(null)
    setLoading(true)

    const validation = isValidAudioFile(file)
    if (!validation.valid) {
      setError(validation.error ?? 'Invalid audio file.')
      setLoading(false)
      return
    }

    const previewUrl = createAudioPreview(file)
    let audioDuration: number | null = null

    try {
      audioDuration = await getAudioDuration(file)
    } catch {
      // Duration detection failed, continue without it
    }

    const audioFile: AudioFile = {
      file,
      previewUrl,
      duration: audioDuration || undefined,
    }

    setSelectedFile(audioFile)
    setPreviewUrl(previewUrl)
    setDuration(audioDuration)
    onFileSelect(audioFile)
    setLoading(false)
  }

  const removeFile = useCallback(() => {
    if (previewUrl) {
      revokeAudioPreview(previewUrl)
    }
    setSelectedFile(null)
    setPreviewUrl(null)
    setDuration(null)
    setError(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
    onFileSelect(null)
  }, [previewUrl, onFileSelect])

  const openFileDialog = useCallback(() => {
    fileInputRef.current?.click()
  }, [])

  if (selectedFile && showPreview) {
    return (
      <Card variant="outlined" padding="md" className="relative">
        <div className="flex items-start gap-4">
          <div className="flex-shrink-0 w-16 h-16 rounded-lg bg-bg-primary flex items-center justify-center">
            <FileAudio className="w-8 h-8 text-primary-blue" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                <p className="font-medium text-text-primary truncate">{selectedFile.file.name}</p>
                <p className="text-sm text-text-secondary mt-0.5">
                  {formatFileSize(selectedFile.file.size)}
                  {duration && ` • ${Math.floor(duration / 60)}:${(duration % 60).toString().padStart(2, '0')}`}
                </p>
              </div>
              <Button variant="ghost" size="sm" onClick={removeFile} aria-label="Remove file">
                <X className="w-4 h-4" />
              </Button>
            </div>

            {previewUrl && (
              <audio
                src={previewUrl}
                controls
                className="w-full mt-3"
                aria-label={`Audio preview of ${selectedFile.file.name}`}
              />
            )}
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 bg-error/10 border border-error/30 rounded-lg text-error text-sm" role="alert">
            {error}
          </div>
        )}
      </Card>
    )
  }

  return (
    <Card variant="outlined" padding="lg" className={`${dragActive ? 'border-primary-blue bg-primary-blue/5' : ''} transition-all duration-200`}>
      <input
        ref={fileInputRef}
        type="file"
        accept={acceptedTypes.join(',')}
        onChange={handleFileSelect}
        className="sr-only"
        id="file-upload"
        disabled={loading}
        aria-describedby="file-upload-description"
      />

      <div
        onDragEnter={handleDrag}
        onDragLeave={handleDrag}
        onDragOver={handleDrag}
        onDrop={handleDrop}
        onClick={openFileDialog}
        className="text-center cursor-pointer"
        role="button"
        tabIndex={0}
        onKeyDown={(e) => e.key === 'Enter' && openFileDialog()}
        aria-label={label}
      >
        <div className="mx-auto w-20 h-20 rounded-full bg-bg-primary flex items-center justify-center mb-4">
          {loading ? (
            <Loader2 className="w-8 h-8 text-primary-blue animate-spin" />
          ) : (
            <Upload className="w-8 h-8 text-text-muted" />
          )}
        </div>

        <p className="text-lg font-medium text-text-primary mb-1">{label}</p>
        <p id="file-upload-description" className="text-text-secondary mb-6">
          {description}
        </p>

        <Button variant="outline" onClick={openFileDialog} disabled={loading} fullWidth>
          <Music className="w-4 h-4" />
          Choose File
        </Button>
      </div>

      {error && (
        <div className="mt-4 p-3 bg-error/10 border border-error/30 rounded-lg text-error text-sm" role="alert">
          {error}
        </div>
      )}
    </Card>
  )
}

export interface DualFileUploadProps {
  onFilesSelect: (referenceFile: AudioFile | null, testFile: AudioFile | null) => void
  referenceLabel?: string
  testLabel?: string
}

export const DualFileUpload = ({
  onFilesSelect,
  referenceLabel = 'Reference Voice',
  testLabel = 'Test Voice',
}: DualFileUploadProps) => {
  const selectedFilesRef = useRef<{
    referenceFile: AudioFile | null
    testFile: AudioFile | null
  }>({ referenceFile: null, testFile: null })

  const handleReferenceSelect = useCallback((file: AudioFile | null) => {
    selectedFilesRef.current.referenceFile = file
    onFilesSelect(file, selectedFilesRef.current.testFile)
  }, [onFilesSelect])

  const handleTestSelect = useCallback((file: AudioFile | null) => {
    selectedFilesRef.current.testFile = file
    onFilesSelect(selectedFilesRef.current.referenceFile, file)
  }, [onFilesSelect])

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <FileUpload
        onFileSelect={handleReferenceSelect}
        label={referenceLabel}
        description="Upload a known genuine recording of the speaker"
        showPreview={true}
      />
      <FileUpload
        onFileSelect={handleTestSelect}
        label={testLabel}
        description="Upload the recording you want to compare"
        showPreview={true}
      />
    </div>
  )
}