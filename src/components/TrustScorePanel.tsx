import { useState } from 'react'
import { ChevronDown, ChevronRight, ShieldCheck } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import type { TrustScore } from '../types'

const METRICS: { key: keyof TrustScore; label: string }[] = [
  { key: 'retrieval_confidence', label: 'Retrieval Confidence' },
  { key: 'source_agreement', label: 'Source Agreement' },
  { key: 'coverage_score', label: 'Coverage Score' },
  { key: 'score_spread', label: 'Score Spread' },
]

function levelColor(level: string) {
  if (level === 'high') return { stroke: '#10b981', text: 'text-emerald-700', bg: 'bg-emerald-50', bar: 'bg-emerald-500' }
  if (level === 'medium') return { stroke: '#f59e0b', text: 'text-amber-700', bg: 'bg-amber-50', bar: 'bg-amber-500' }
  return { stroke: '#ef4444', text: 'text-red-700', bg: 'bg-red-50', bar: 'bg-red-500' }
}

function metricBarColor(value: number) {
  if (value >= 0.8) return 'bg-emerald-500'
  if (value >= 0.6) return 'bg-amber-500'
  return 'bg-red-500'
}

export default function TrustScorePanel({ trustScore }: { trustScore: TrustScore }) {
  const [isOpen, setIsOpen] = useState(false)

  const colors = levelColor(trustScore.level)
  const pct = Math.round(trustScore.overall * 100)
  const radius = 32
  const circumference = 2 * Math.PI * radius
  const dashOffset = circumference * (1 - trustScore.overall)

  return (
    <div className="mt-2 rounded-xl border border-[#E1E3E1] bg-white/80 backdrop-blur-sm overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between px-4 py-3 text-sm hover:bg-gray-50 transition-colors"
      >
        <div className="flex items-center gap-2">
          {isOpen ? <ChevronDown size={16} className="text-gray-400" /> : <ChevronRight size={16} className="text-gray-400" />}
          <ShieldCheck size={16} className={colors.text} />
          <span className="font-medium text-gray-700">Trust Score</span>
        </div>
        <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${colors.bg} ${colors.text}`}>
          {trustScore.level.charAt(0).toUpperCase() + trustScore.level.slice(1)} {pct}%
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
            <div className="border-t border-[#E1E3E1] px-4 py-4 flex gap-6 items-center">
              {/* Radial gauge */}
              <div className="shrink-0 relative w-20 h-20">
                <svg width="80" height="80" viewBox="0 0 80 80">
                  <circle
                    cx="40" cy="40" r={radius}
                    fill="none" stroke="#e5e7eb" strokeWidth="6"
                  />
                  <motion.circle
                    cx="40" cy="40" r={radius}
                    fill="none"
                    stroke={colors.stroke}
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeDasharray={circumference}
                    initial={{ strokeDashoffset: circumference }}
                    animate={{ strokeDashoffset: dashOffset }}
                    transition={{ duration: 0.8, ease: 'easeOut' }}
                    transform="rotate(-90 40 40)"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className={`text-lg font-bold ${colors.text}`}>{pct}%</span>
                  <span className="text-[10px] text-gray-400 uppercase tracking-wide">Trust</span>
                </div>
              </div>

              {/* Metric bars */}
              <div className="flex-1 space-y-2.5">
                {METRICS.map(({ key, label }, i) => {
                  const value = trustScore[key] as number
                  return (
                    <motion.div
                      key={key}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.08, duration: 0.3 }}
                    >
                      <div className="flex items-center justify-between text-xs mb-0.5">
                        <span className="text-gray-600">{label}</span>
                        <span className="text-gray-500 font-medium">{Math.round(value * 100)}%</span>
                      </div>
                      <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                        <motion.div
                          className={`h-full rounded-full ${metricBarColor(value)}`}
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.round(value * 100)}%` }}
                          transition={{ duration: 0.6, delay: 0.15 + i * 0.08, ease: 'easeOut' }}
                        />
                      </div>
                    </motion.div>
                  )
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
