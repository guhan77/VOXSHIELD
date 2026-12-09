import { useEffect, useState } from 'react'
import { History as HistoryIcon, Clock, Download, ArrowRight, ShieldCheck, AlertTriangle } from 'lucide-react'
import { Card } from '../components/ui/Card'
import { Button } from '../components/ui/Button'
import { downloadReport, getHistory } from '../services/api'
import type { HistoryItem } from '../types'

export const History = () => {
  const [items, setItems] = useState<HistoryItem[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadHistory()
  }, [])

  const loadHistory = async () => {
    setLoading(true)
    setError(null)
    try {
      const response = await getHistory()
      if (response.error) {
        setError(response.error)
      } else if (response.data) {
        setItems(response.data)
      }
    } catch {
      setError('Failed to load history')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 border-b border-border-color pb-6 sm:flex-row sm:items-center">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-primary-blue">
          <HistoryIcon className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary-blue">Saved activity</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-text-primary">History & reports</h1>
          <p className="mt-1 text-sm leading-6 text-text-secondary">
            Browse previous audio analyses and voice comparisons.
          </p>
        </div>
      </div>

      {loading && (
        <div className="flex flex-col items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary-blue mb-4" />
          <p className="text-text-secondary">Loading history…</p>
        </div>
      )}

      {!loading && error && (
        <Card padding="md" variant="outlined">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-error mt-0.5" />
            <div className="flex-1">
              <p className="text-text-primary font-medium mb-1">Unable to load history</p>
              <p className="text-text-secondary text-sm">{error}</p>
            </div>
          </div>
          <div className="mt-4">
            <Button variant="outline" onClick={() => window.location.reload()} fullWidth>
              <ArrowRight className="w-4 h-4 mr-2" />
              Refresh
            </Button>
          </div>
        </Card>
      )}

      {!loading && !error && items.length === 0 && (
        <Card padding="lg" variant="default" className="text-center py-12">
          <Clock className="w-16 h-16 text-text-muted mx-auto mb-4" aria-hidden="true" />
          <h3 className="text-lg font-medium text-text-primary mb-2">No analyses yet</h3>
          <p className="text-text-secondary mb-6">
            Start by analysing an audio recording or comparing two voices.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="primary" onClick={() => window.location.href = '/analyse'} fullWidth={window.innerWidth < 640}>
              Analyse Audio
            </Button>
            <Button variant="outline" onClick={() => window.location.href = '/compare'} fullWidth={window.innerWidth < 640}>
              Voice Comparison
            </Button>
          </div>
        </Card>
      )}

      {!loading && !error && items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => (
            <HistoryCard key={item.id} item={item} />
          ))}
        </div>
      )}
    </div>
  )
}

function HistoryCard({ item }: { item: HistoryItem }) {
  const isAnalysis = item.type === 'analysis'
  const title = item.type === 'analysis'
    ? item.result.filename || 'Audio Analysis'
    : item.result.reference_filename || 'Voice Comparison'
  const date = new Date(item.created_at).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })

  return (
    <Card padding="md" variant="default" className="group hover:bg-bg-card-hover transition-colors cursor-pointer">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-bg-primary flex items-center justify-center">
            {isAnalysis ? (
              <ShieldCheck className="w-6 h-6 text-primary-blue" aria-hidden="true" />
            ) : (
              <AlertTriangle className="w-6 h-6 text-cyan" aria-hidden="true" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-text-primary truncate">
              {title}
            </p>
            <p className="text-xs text-text-secondary">
              {isAnalysis ? 'Synthetic speech analysis' : 'Voice similarity comparison'} • {date}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 md:ml-4">
          {isAnalysis && item.result.verdict && (
            <span className={`text-xs font-medium px-2.5 py-1 rounded-full ${
              item.result.verdict === 'genuine'
                ? 'bg-green/10 text-green'
                : item.result.verdict === 'synthetic'
                  ? 'bg-orange/10 text-orange'
                  : 'bg-gray/10 text-gray'
            }`}>
              {item.result.verdict.charAt(0).toUpperCase() + item.result.verdict.slice(1)}
            </span>
          )}
          {!isAnalysis && item.result.verdict && (
            <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-cyan/10 text-cyan">
              Similarity: {Math.round(item.result.similarity_score * 100)}%
            </span>
          )}
          <Button
            variant="outline"
            size="sm"
            onClick={() => downloadReport(item.id, item.type)}
          >
            <Download className="w-4 h-4 mr-1" /> Report
          </Button>
        </div>
      </div>
    </Card>
  )
}

export default History