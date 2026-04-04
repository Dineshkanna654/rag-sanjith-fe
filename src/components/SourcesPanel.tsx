import { useState } from 'react'
import { ChevronDown, ChevronRight, FileText } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import type { Source } from '../types'

function scoreColor(score: number): string {
  if (score >= 0.8) return 'bg-emerald-500'
  if (score >= 0.6) return 'bg-amber-500'
  return 'bg-red-500'
}

function scoreTextColor(score: number): string {
  if (score >= 0.8) return 'text-emerald-700 bg-emerald-50'
  if (score >= 0.6) return 'text-amber-700 bg-amber-50'
  return 'text-red-700 bg-red-50'
}

function confidenceLabel(avg: number): { label: string; color: string } {
  if (avg >= 0.8) return { label: 'High', color: 'text-emerald-700 bg-emerald-50' }
  if (avg >= 0.6) return { label: 'Medium', color: 'text-amber-700 bg-amber-50' }
  return { label: 'Low', color: 'text-red-700 bg-red-50' }
}

export default function SourcesPanel({ sources }: { sources: Source[] }) {
  const [isOpen, setIsOpen] = useState(false)
  const [expandedId, setExpandedId] = useState<number | null>(null)

  if (!sources || sources.length === 0) return null

  const avgScore = sources.reduce((sum, s) => sum + s.score, 0) / sources.length
  const confidence = confidenceLabel(avgScore)

  return (
    <div className="mt-2 rounded-xl border border-[#E1E3E1] bg-white/80 backdrop-blur-sm overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          {isOpen ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
          <span className="font-medium text-gray-700">{sources.length} sources retrieved</span>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${confidence.color}`}>
          {confidence.label} {Math.round(avgScore * 100)}%
        </span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="border-t border-[#E1E3E1] divide-y divide-[#E1E3E1]">
              {sources.map((source) => {
                const filename = source.metadata.source.split('/').pop() || source.metadata.source
                const isExpanded = expandedId === source.id

                return (
                  <div key={source.id} className="px-4 py-3">
                    <button
                      onClick={() => setExpandedId(isExpanded ? null : source.id)}
                      className="w-full flex items-center gap-3 text-left"
                    >
                      <span className="shrink-0 w-7 h-7 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center text-xs font-bold">
                        {source.id}
                      </span>
                      <FileText size={14} className="shrink-0 text-gray-400" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium text-gray-800 truncate">{filename}</span>
                          {source.metadata.page != null && (
                            <span className="text-xs text-gray-400">p.{source.metadata.page}</span>
                          )}
                        </div>
                      </div>
                      <div className="shrink-0 flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${scoreColor(source.score)}`}
                            style={{ width: `${Math.round(source.score * 100)}%` }}
                          />
                        </div>
                        <span className={`text-xs font-medium px-1.5 py-0.5 rounded ${scoreTextColor(source.score)}`}>
                          {Math.round(source.score * 100)}%
                        </span>
                      </div>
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
                          <p className="mt-2 ml-10 text-xs text-gray-500 leading-relaxed bg-gray-50 rounded-lg p-3 whitespace-pre-wrap">
                            {source.content}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
