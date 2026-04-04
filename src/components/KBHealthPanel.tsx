import { useState } from 'react'
import { CheckCircle, AlertTriangle, XCircle, RefreshCw, Wrench, ChevronDown, ChevronRight, Database, FileText, Layers } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { fetchKBHealth, triggerKBHeal } from '../api'
import type { HealthReport, HealResult } from '../types'

const STATUS_CONFIG = {
  healthy: { color: 'text-emerald-600', bg: 'bg-emerald-50', ring: 'ring-emerald-500', pulse: 'bg-emerald-500', label: 'Healthy' },
  degraded: { color: 'text-amber-600', bg: 'bg-amber-50', ring: 'ring-amber-500', pulse: 'bg-amber-500', label: 'Degraded' },
  unhealthy: { color: 'text-red-600', bg: 'bg-red-50', ring: 'ring-red-500', pulse: 'bg-red-500', label: 'Unhealthy' },
} as const

const CHECK_ICON = {
  ok: <CheckCircle size={18} className="text-emerald-500" />,
  warning: <AlertTriangle size={18} className="text-amber-500" />,
  error: <XCircle size={18} className="text-red-500" />,
} as const

const CHECK_LABELS: Record<string, { label: string; icon: React.ReactNode }> = {
  chroma_sync: { label: 'ChromaDB Sync', icon: <Database size={16} /> },
  ghost_documents: { label: 'Ghost Documents', icon: <FileText size={16} /> },
  orphaned_chunks: { label: 'Orphaned Chunks', icon: <Layers size={16} /> },
  legacy_chunks: { label: 'Legacy Chunks', icon: <Layers size={16} /> },
  count_drift: { label: 'Count Drift', icon: <Database size={16} /> },
}

function CheckDetail({ name, check }: { name: string; check: Record<string, unknown> }) {
  const entries = Object.entries(check).filter(([k]) => k !== 'status')
  if (entries.length === 0) return null

  return (
    <div className="mt-2 ml-8 text-xs text-gray-500 space-y-1">
      {entries.map(([key, value]) => {
        if (Array.isArray(value) && value.length === 0) return null
        if (Array.isArray(value)) {
          return (
            <div key={key}>
              <span className="font-medium text-gray-600">{key}:</span>
              <ul className="ml-3 mt-0.5 space-y-0.5">
                {value.map((item, i) => (
                  <li key={i} className="text-gray-500">
                    {typeof item === 'object' ? JSON.stringify(item) : String(item)}
                  </li>
                ))}
              </ul>
            </div>
          )
        }
        return (
          <div key={key}>
            <span className="font-medium text-gray-600">{key}:</span>{' '}
            {typeof value === 'object' ? JSON.stringify(value) : String(value)}
          </div>
        )
      })}
    </div>
  )
}

export default function KBHealthPanel() {
  const [report, setReport] = useState<HealthReport | null>(null)
  const [healResult, setHealResult] = useState<HealResult | null>(null)
  const [loading, setLoading] = useState(false)
  const [healing, setHealing] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [expandedCheck, setExpandedCheck] = useState<string | null>(null)

  const runCheck = async () => {
    setLoading(true)
    setError(null)
    setHealResult(null)
    try {
      const data = await fetchKBHealth()
      setReport(data)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Health check failed')
    } finally {
      setLoading(false)
    }
  }

  const runHeal = async () => {
    setHealing(true)
    setError(null)
    try {
      const data = await triggerKBHeal()
      setHealResult(data)
      // Re-run health check to show updated status
      const updated = await fetchKBHealth()
      setReport(updated)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Healing failed')
    } finally {
      setHealing(false)
    }
  }

  const statusConfig = report ? STATUS_CONFIG[report.status] : null

  return (
    <div className="bg-white rounded-2xl border border-[#E1E3E1] shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-6 border-b border-gray-100">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-gray-900">Knowledge Base Health</h3>
            <p className="text-xs text-gray-400 mt-0.5">Cross-reference PostgreSQL and ChromaDB state</p>
          </div>
          <div className="flex items-center gap-2">
            {report && report.healable_count > 0 && (
              <button
                onClick={runHeal}
                disabled={healing}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-amber-700 bg-amber-50 rounded-lg hover:bg-amber-100 disabled:opacity-50 transition-colors"
              >
                <Wrench size={14} className={healing ? 'animate-spin' : ''} />
                {healing ? 'Healing...' : `Auto-Heal (${report.healable_count})`}
              </button>
            )}
            <button
              onClick={runCheck}
              disabled={loading}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-gray-700 bg-gray-50 rounded-lg hover:bg-gray-100 disabled:opacity-50 transition-colors"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
              {loading ? 'Checking...' : 'Run Health Check'}
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mt-4 p-3 text-xs text-red-700 bg-red-50 rounded-lg">
          {error}
        </div>
      )}

      {/* No data yet */}
      {!report && !loading && !error && (
        <div className="p-12 text-center text-gray-400">
          <Database size={32} className="mx-auto mb-3 opacity-40" />
          <p className="text-sm">Click "Run Health Check" to diagnose your knowledge base</p>
        </div>
      )}

      {/* Loading skeleton */}
      {loading && !report && (
        <div className="p-6 space-y-3">
          {[1, 2, 3].map(i => (
            <div key={i} className="h-10 bg-gray-50 rounded-lg animate-pulse" />
          ))}
        </div>
      )}

      {/* Report */}
      {report && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
        >
          {/* Overall status */}
          <div className="px-6 py-4 flex items-center gap-4 border-b border-gray-100">
            <div className="relative">
              <div className={`w-3 h-3 rounded-full ${statusConfig!.pulse}`} />
              <div className={`absolute inset-0 w-3 h-3 rounded-full ${statusConfig!.pulse} animate-ping opacity-50`} />
            </div>
            <div>
              <span className={`text-sm font-semibold ${statusConfig!.color}`}>{statusConfig!.label}</span>
              <span className="text-xs text-gray-400 ml-2">
                checked {new Date(report.checked_at).toLocaleTimeString()}
              </span>
            </div>
          </div>

          {/* Summary row */}
          <div className="grid grid-cols-3 gap-4 px-6 py-4 border-b border-gray-100">
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{report.summary.total_documents}</div>
              <div className="text-xs text-gray-400">Documents</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{report.summary.total_chunks_pg}</div>
              <div className="text-xs text-gray-400">PG Chunks</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold text-gray-900">{report.summary.total_chunks_chroma}</div>
              <div className="text-xs text-gray-400">ChromaDB Chunks</div>
            </div>
          </div>

          {/* Individual checks */}
          <div className="divide-y divide-gray-100">
            {Object.entries(report.checks).map(([name, check]) => {
              const meta = CHECK_LABELS[name] || { label: name, icon: <Database size={16} /> }
              const status = check.status as 'ok' | 'warning' | 'error'
              const isExpanded = expandedCheck === name

              return (
                <div key={name} className="px-6 py-3">
                  <button
                    onClick={() => setExpandedCheck(isExpanded ? null : name)}
                    className="w-full flex items-center gap-3 text-left"
                  >
                    {isExpanded
                      ? <ChevronDown size={14} className="text-gray-400 shrink-0" />
                      : <ChevronRight size={14} className="text-gray-400 shrink-0" />
                    }
                    <span className="text-gray-400 shrink-0">{meta.icon}</span>
                    <span className="flex-1 text-sm text-gray-700">{meta.label}</span>
                    {CHECK_ICON[status]}
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.15 }}
                        className="overflow-hidden"
                      >
                        <CheckDetail name={name} check={check as Record<string, unknown>} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </motion.div>
      )}

      {/* Heal result toast */}
      <AnimatePresence>
        {healResult && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="mx-6 mb-4 mt-2 p-4 bg-emerald-50 border border-emerald-200 rounded-xl"
          >
            <div className="flex items-center gap-2 mb-2">
              <CheckCircle size={16} className="text-emerald-600" />
              <span className="text-sm font-medium text-emerald-800">
                Healed {healResult.issues_fixed} issue{healResult.issues_fixed !== 1 ? 's' : ''}
              </span>
            </div>
            <ul className="text-xs text-emerald-700 space-y-1 ml-6">
              {healResult.actions.map((action, i) => (
                <li key={i}>
                  {action.type === 'reconcile_count' && action.details}
                  {action.type === 'purge_orphaned' && `Purged ${action.chunks_removed} orphaned chunks`}
                  {action.type === 'mark_stale' && `Marked ${action.documents_marked} ghost documents as stale`}
                </li>
              ))}
            </ul>
            {healResult.remaining.length > 0 && (
              <div className="mt-2 pt-2 border-t border-emerald-200">
                <p className="text-xs text-amber-700">
                  {healResult.remaining.map(r => `${r.count} ${r.type}: ${r.message}`).join('; ')}
                </p>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
