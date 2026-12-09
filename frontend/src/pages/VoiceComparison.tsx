import { useState, useCallback } from 'react'
import { Loader2, AlertTriangle, Info, UserCheck, UserX, UserMinus } from 'lucide-react'
import { DualFileUpload } from '../components/ui/FileUpload'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { CircularProgress } from '../components/ui/Progress'
import { compareVoices, downloadReport } from '../services/api'
import type { AudioFile, VoiceComparisonResult } from '../types'

interface VerdictInfo {
  label: string
  color: string
  icon: 'user-check' | 'user-x' | 'user-minus'
}

const VERDICT_CONFIG: Record<string, VerdictInfo> = {
  same_speaker: {
    label: 'Demo score: possibly the same speaker',
    color: '#10B981',
    icon: 'user-check',
  },
  different_speaker: {
    label: 'Demo score: possibly different speakers',
    color: '#F59E0B',
    icon: 'user-x',
  },
  uncertain: {
    label: 'Demo score: uncertain',
    color: '#94A3B8',
    icon: 'user-minus',
  },
}

export const VoiceComparison = () => {
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'complete' | 'error'>('idle')
  const [progress, setProgress] = useState(0)
  const [referenceFile, setReferenceFile] = useState<File | null>(null)
  const [testFile, setTestFile] = useState<File | null>(null)
  const [result, setResult] = useState<VoiceComparisonResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [processedBy, setProcessedBy] = useState<string | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportLoading, setReportLoading] = useState(false)

  const handleFilesSelect = useCallback((referenceAudio: AudioFile | null, testAudio: AudioFile | null) => {
    setReferenceFile(referenceAudio?.file ?? null)
    setTestFile(testAudio?.file ?? null)
    setResult(null)
    setError(null)
    setProcessedBy(null)
    setReportError(null)
    setStatus('idle')

  }, [])

  const canCompare = referenceFile && testFile

  const handleCompare = async () => {
    if (!referenceFile || !testFile) return

    setError(null)
    setStatus('uploading')
    setProgress(0)

    try {
      const response = await compareVoices(referenceFile, testFile, (progressInfo) => {
        setProgress(progressInfo.percentage)
      })

      setStatus('processing')
      setProgress(100)

      if (response.error) {
        setError(response.error)
        setStatus('error')
        return
      }

      if (!response.data) {
        setError('No result returned from server')
        setStatus('error')
        return
      }

      setResult(response.data)
      setProcessedBy('voxshield-demo-random-v1')
      setStatus('complete')
    } catch {
      setError('An unexpected error occurred while comparing the recordings')
      setStatus('error')
    }
  }

  const handleRetry = () => {
    setStatus('idle')
    setError(null)
    setResult(null)
  }

  const handleReportDownload = async () => {
    if (!result) return
    setReportLoading(true)
    setReportError(null)
    const response = await downloadReport(result.id, 'comparison')
    setReportError(response.error)
    setReportLoading(false)
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border-color pb-6 sm:flex-row sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-cyan/10 text-cyan">
          <UserCheck className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-cyan">Comparison tool</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">Voice comparison</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
            Try the comparison demo with two recordings. Current similarity scores are simulated and do not analyze the audio.
          </p>
        </div>
      </div>

      {status === 'idle' ? (
        <div className="mx-auto w-full max-w-4xl space-y-5">
          <DualFileUpload
            onFilesSelect={handleFilesSelect}
            referenceLabel="Reference Voice"
            testLabel="Test Voice"
          />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-muted">Choose two WAV, MP3, or M4A recordings · up to 50 MB each</p>
            <Button onClick={handleCompare} disabled={!canCompare} className="sm:min-w-48">
            Compare Voices
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {status === 'uploading' && (
            <Card padding="md" variant="elevated">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-cyan animate-spin" />
                <p className="text-text-primary">Uploading recordings…</p>
              </div>
              <div className="mt-4">
                <CircularProgress value={progress} size={60} strokeWidth={4} showValue />
              </div>
            </Card>
          )}

          {status === 'processing' && (
            <Card padding="md" variant="elevated">
              <div className="flex flex-col items-center gap-3 text-center">
                <CircularProgress value={progress} />
                <p className="text-text-primary">Comparing voice characteristics. This may take a moment.</p>
              </div>
            </Card>
          )}

          {status === 'complete' && result && (
            <ComparisonResultsCard
              result={result}
              processedBy={processedBy}
              onDownload={handleReportDownload}
              downloading={reportLoading}
              downloadError={reportError}
            />
          )}

          {status === 'error' && (
            <Card padding="md" variant="outlined">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-error mt-0.5" />
                <div className="flex-1">
                  <p className="text-text-primary font-medium mb-1">Something went wrong</p>
                  <p className="text-text-secondary text-sm">{error}</p>
                </div>
              </div>
              <div className="mt-4">
                <Button variant="outline" onClick={handleRetry} fullWidth>
                  Try Again
                </Button>
              </div>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}

function ComparisonResultsCard({
  result,
  processedBy,
  onDownload,
  downloading,
  downloadError,
}: {
  result: VoiceComparisonResult
  processedBy: string | null
  onDownload: () => void
  downloading: boolean
  downloadError: string | null
}) {
  const verdictConfig = VERDICT_CONFIG[result.verdict] || VERDICT_CONFIG.uncertain
  const Icon = verdictConfig.icon === 'user-check' ? UserCheck : verdictConfig.icon === 'user-x' ? UserX : UserMinus
  const similarityPct = Math.round(result.similarity_score * 100)
  const confidencePct = Math.round(result.confidence * 100)

  return (
    <Card padding="lg" variant="elevated" className="animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center gap-6 mb-6">
        <div className="flex-shrink-0 w-20 h-20 rounded-full bg-bg-primary flex items-center justify-center">
          <Icon className="w-10 h-10" strokeWidth={2} />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-text-primary mb-1">{verdictConfig.label}</h2>
          <p className="text-text-secondary">
            Voice similarity score: {similarityPct}%
          </p>
        </div>
      </div>

      {/* Similarity meter */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-1.5">
          <span className="text-text-secondary">Different speakers</span>
          <span className="text-text-primary">{similarityPct}%</span>
          <span className="text-text-secondary">Same speaker</span>
        </div>
        <div className="w-full bg-bg-primary rounded-full h-3 overflow-hidden relative">
          <div className="absolute top-0 left-0 h-full bg-gradient-to-r from-error via-warning to-success" style={{ width: `${similarityPct}%` }} />
          <div className="relative z-10 w-1 h-6 bg-white rounded-sm" style={{ left: `${similarityPct}%` }} />
        </div>
        <div className="flex justify-between text-xs text-text-muted mt-1.5">
          <span>Low</span>
          <span>High</span>
        </div>
      </div>

      {/* Confidence */}
      <div className="mb-6">
        <div className="flex justify-between text-sm mb-1.5">
          <span className="text-text-secondary">Distance from middle score</span>
          <span className="text-text-primary">{confidencePct}%</span>
        </div>
        <div className="w-full bg-bg-primary rounded-full h-2 overflow-hidden">
          <div className="bg-cyan h-full rounded-full" style={{ width: `${confidencePct}%` }} />
        </div>
      </div>

      {/* Explanation */}
      <div className="bg-bg-primary/50 rounded-lg p-4 border border-border-color mb-6">
        <h3 className="text-sm font-medium text-text-primary mb-2 flex items-center gap-2">
          <Info className="w-4 h-4" aria-hidden="true" />
          What this means
        </h3>
        <p className="text-text-secondary text-sm leading-relaxed">
          {getExplanation(result.verdict)}
        </p>
      </div>

      {/* Limitations */}
      <div className="bg-bg-primary/50 rounded-lg p-4 border border-border-color mb-6">
        <h3 className="text-sm font-medium text-text-secondary mb-2 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-text-muted" aria-hidden="true" />
          Important limitations
        </h3>
        <ul className="text-text-secondary text-sm leading-relaxed space-y-2 list-disc pl-5">
          <li>Demo mode: the current score is randomly generated and is not produced by a speaker-recognition model.</li>
          <li>Short clips (under 10 seconds) may produce unreliable comparisons.</li>
          <li>Background noise, recording quality, and speaking style affect results.</li>
          <li>The result is not evidence about the recordings. Do not use it to make real-world decisions.</li>
        </ul>
      </div>

      {/* Download report */}
      <div className="pt-6 border-t border-border-color flex items-center justify-between gap-4">
        <div className="text-xs text-text-muted">
          Processed by: {processedBy || 'VOXSHIELD voice model'}
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onDownload} loading={downloading}>
            Download JSON report
          </Button>
        </div>
      </div>
      {downloadError && <p className="mt-3 text-right text-sm text-error" role="alert">{downloadError}</p>}
    </Card>
  )
}

function getExplanation(verdict: string): string {
  if (verdict === 'same_speaker') {
    return 'The demo randomly generated a score in the possible-same-speaker range. It did not listen to or compare these recordings and cannot establish identity.'
  }
  if (verdict === 'different_speaker') {
    return 'The demo randomly generated a score in the possible-different-speaker range. It did not compare these recordings and this result is not evidence about the speakers.'
  }
  return 'The demo randomly generated a score near its uncertain range. No audio analysis or speaker-recognition inference was performed.'
}

export default VoiceComparison