import { useState, useCallback } from 'react'
import { Mic, Loader2, AlertTriangle, ShieldCheck, Info, Download } from 'lucide-react'
import { FileUpload } from '../components/ui/FileUpload'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { CircularProgress } from '../components/ui/Progress'
import { analyseAudio, downloadReport } from '../services/api'
import type { AnalysisResult, AudioFile } from '../types'

interface VerdictInfo {
  label: string
  color: string
  icon: 'shield-check' | 'alert-triangle' | 'info'
}

const VERDICT_CONFIG: Record<string, VerdictInfo> = {
  genuine: {
    label: 'Demo score: likely genuine',
    color: '#10B981',
    icon: 'shield-check',
  },
  synthetic: {
    label: 'Demo score: potentially synthetic',
    color: '#F59E0B',
    icon: 'alert-triangle',
  },
  uncertain: {
    label: 'Demo score: uncertain',
    color: '#94A3B8',
    icon: 'info',
  },
}

export const AudioAnalysis = () => {
  const [status, setStatus] = useState<'idle' | 'uploading' | 'processing' | 'complete' | 'error'>('idle')
  const [progress, setProgress] = useState(0)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [result, setResult] = useState<AnalysisResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [processedBy, setProcessedBy] = useState<string | null>(null)
  const [reportError, setReportError] = useState<string | null>(null)
  const [reportLoading, setReportLoading] = useState(false)

  const handleFileSelect = useCallback((audioFile: AudioFile | null) => {
    setSelectedFile(audioFile?.file ?? null)
    setResult(null)
    setError(null)
    setProcessedBy(null)
    setReportError(null)
    setStatus('idle')

  }, [])

  const handleAnalyse = async () => {
    if (!selectedFile) return

    setError(null)
    setStatus('uploading')
    setProgress(0)

    try {
      const response = await analyseAudio(selectedFile, (progressInfo) => {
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
      setError('An unexpected error occurred while analysing your audio')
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
    const response = await downloadReport(result.id, 'analysis')
    setReportError(response.error)
    setReportLoading(false)
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border-color pb-6 sm:flex-row sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary-blue">
          <Mic className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-blue">Detection tool</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">Audio analysis</h1>
          <p className="mt-1 max-w-2xl text-sm leading-6 text-text-secondary">
            Upload a recording to try the VOXSHIELD demo. The current scores are simulated and do not analyze the audio.
          </p>
        </div>
      </div>

      {status === 'idle' ? (
        <div className="mx-auto w-full max-w-3xl space-y-4">
          <FileUpload onFileSelect={handleFileSelect} />
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-xs text-text-muted">WAV, MP3, or M4A · up to 50 MB</p>
            <Button onClick={handleAnalyse} disabled={!selectedFile} className="sm:min-w-48">
            Analyse Audio
            </Button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {status === 'uploading' && (
            <Card padding="md" variant="elevated">
              <div className="flex items-center gap-3">
                <Loader2 className="w-5 h-5 text-primary-blue animate-spin" />
                <p className="text-text-primary">Uploading your audio file…</p>
              </div>
              <ProgressElement value={progress} />
            </Card>
          )}

          {status === 'processing' && (
            <Card padding="md" variant="elevated">
              <div className="flex flex-col items-center gap-3 text-center">
                <CircularProgress value={progress} />
                <p className="text-text-primary">Processing your audio. This may take a moment.</p>
              </div>
            </Card>
          )}

          {status === 'complete' && result && (
            <ResultsCard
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

function ProgressElement({ value }: { value: number }) {
  return (
    <div className="mt-4">
      <CircularProgress value={value} size={60} strokeWidth={4} showValue />
    </div>
  )
}

function ResultsCard({
  result,
  processedBy,
  onDownload,
  downloading,
  downloadError,
}: {
  result: AnalysisResult
  processedBy: string | null
  onDownload: () => void
  downloading: boolean
  downloadError: string | null
}) {
  const verdictConfig = getVerdictConfig(result.verdict)
  const Icon = verdictConfig.icon === 'shield-check' ? ShieldCheck : verdictConfig.icon === 'alert-triangle' ? AlertTriangle : Info

  const syntheticPct = Math.round(result.synthetic_probability * 100)
  const genuinePct = Math.round(result.genuine_probability * 100)
  const uncertaintyPct = Math.round(result.uncertainty * 100)

  return (
    <Card padding="lg" variant="elevated" className="animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center gap-6 mb-6">
        <div className="flex-shrink-0 w-20 h-20 rounded-full bg-bg-primary flex items-center justify-center">
          <Icon className="w-10 h-10" strokeWidth={2} />
        </div>
        <div className="flex-1">
          <h2 className="text-xl font-bold text-text-primary mb-1">{verdictConfig.label}</h2>
          <p className={`text-sm font-medium ${verdictConfig.color === '#10B981' ? 'text-success' : verdictConfig.color === '#F59E0B' ? 'text-warning' : 'text-text-muted'}`}>
            Synthetic speech probability: {syntheticPct}%
          </p>
        </div>
      </div>

      {/* Probability bars */}
      <div className="space-y-4 mb-6">
        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <span className="text-text-secondary">Genuine speech</span>
            <span className="text-text-primary">{genuinePct}%</span>
          </div>
          <div className="w-full bg-bg-primary rounded-full h-2 overflow-hidden">
            <div className="bg-success h-full rounded-full" style={{ width: `${genuinePct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <span className="text-text-secondary">Synthetic speech</span>
            <span className="text-text-primary">{syntheticPct}%</span>
          </div>
          <div className="w-full bg-bg-primary rounded-full h-2 overflow-hidden">
            <div className="bg-warning h-full rounded-full" style={{ width: `${syntheticPct}%` }} />
          </div>
        </div>
        <div>
          <div className="flex justify-between text-sm mb-1.5">
            <span className="text-text-secondary">Distance from undecided</span>
            <span className="text-text-primary">{100 - uncertaintyPct}%</span>
          </div>
          <div className="w-full bg-bg-primary rounded-full h-2 overflow-hidden">
            <div className="bg-primary-blue h-full rounded-full" style={{ width: `${100 - uncertaintyPct}%` }} />
          </div>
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
          <li>Demo mode: the current scores are randomly generated and are not produced by an AI model.</li>
          <li>Short clips (under 10 seconds) may produce unreliable results.</li>
          <li>Background noise, music, or heavy compression can affect accuracy.</li>
          <li>The result is not evidence about the uploaded recording. Do not use it to make real-world decisions.</li>
        </ul>
      </div>

      {/* Download report */}
      <div className="pt-6 border-t border-border-color flex items-center justify-between gap-4">
        <div className="text-xs text-text-muted">
          Processed by: {processedBy || 'VOXSHIELD model'} • {result.file_size_bytes} bytes
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" size="sm" onClick={onDownload} loading={downloading}>
            <Download className="w-4 h-4" />
            Download JSON report
          </Button>
        </div>
      </div>
      {downloadError && <p className="mt-3 text-right text-sm text-error" role="alert">{downloadError}</p>}
    </Card>
  )
}

function getVerdictConfig(verdict: string) {
  return VERDICT_CONFIG[verdict] || VERDICT_CONFIG.uncertain
}

function getExplanation(verdict: string): string {
  if (verdict === 'genuine') {
    return 'The demo randomly generated a score in the likely-genuine range. It did not listen to or analyze this recording and cannot establish authenticity.'
  }
  if (verdict === 'synthetic') {
    return 'The demo randomly generated a score in the potentially-synthetic range. It did not inspect this recording and this result is not evidence of synthetic speech.'
  }
  return 'The demo randomly generated a score near its uncertain range. No audio analysis or machine-learning inference was performed.'
}

export default AudioAnalysis