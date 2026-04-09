import { Loader2, Trophy, CheckCircle, XCircle } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import ReactMarkdown from 'react-markdown'
import type { MultiMessage } from '../types'
import SourcesPanel from './SourcesPanel'
import TrustScorePanel from './TrustScorePanel'

function displayName(model: string): string {
  return model.replace(/:latest$/, '')
}

interface Props {
  message: MultiMessage
}

export default function MultiModelResponse({ message }: Props) {
  const { models, responses, sources, trustScore, arbitration } = message

  return (
    <div className="w-full">
      {/* Shared metadata */}
      {trustScore && <TrustScorePanel trustScore={trustScore} />}
      {sources && sources.length > 0 && <SourcesPanel sources={sources} />}

      {/* Model columns */}
      <div className={[
        'grid gap-4 mt-4',
        models.length === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3',
      ].join(' ')}>
        {models.map(model => {
          const resp = responses[model] ?? { model, content: '', done: false }
          const isWinner = arbitration?.winner === model
          const score = arbitration?.scores[model]

          return (
            <motion.div
              key={model}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={[
                'bg-white border rounded-2xl p-4 shadow-sm flex flex-col gap-3',
                isWinner ? 'border-indigo-400 ring-1 ring-indigo-300' : 'border-[#E1E3E1]',
              ].join(' ')}
            >
              {/* Model header */}
              <div className="flex items-center justify-between">
                <span className="text-xs font-mono font-semibold px-2 py-1 rounded-full bg-indigo-50 text-indigo-700">
                  {displayName(model)}
                </span>
                <div className="flex items-center gap-1.5">
                  {resp.error
                    ? <XCircle size={16} className="text-red-500" />
                    : resp.done
                      ? <CheckCircle size={16} className="text-emerald-500" />
                      : <Loader2 size={16} className="animate-spin text-indigo-400" />
                  }
                  {isWinner && (
                    <span className="text-[10px] font-bold bg-amber-400 text-amber-900 px-1.5 py-0.5 rounded">
                      WINNER
                    </span>
                  )}
                </div>
              </div>

              {/* Response content */}
              <div className="prose prose-sm max-w-none flex-1 text-gray-800 min-h-[4rem]">
                {resp.error
                  ? <p className="text-red-500 text-sm">{resp.error}</p>
                  : <ReactMarkdown>{resp.content || ' '}</ReactMarkdown>
                }
              </div>

              {/* Per-model score bar (only after arbitration) */}
              {score && (
                <div className="pt-2 border-t border-gray-100">
                  <div className="flex items-center justify-between text-xs text-gray-500 mb-1">
                    <span>Score</span>
                    <span className="font-semibold text-gray-700">{Math.round(score.total * 100)}%</span>
                  </div>
                  <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                    <motion.div
                      className={isWinner ? 'h-full bg-indigo-500 rounded-full' : 'h-full bg-gray-400 rounded-full'}
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.round(score.total * 100)}%` }}
                      transition={{ duration: 0.6, ease: 'easeOut' }}
                    />
                  </div>
                </div>
              )}
            </motion.div>
          )
        })}
      </div>

      {/* Arbitration card */}
      <AnimatePresence>
        {arbitration && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="mt-4 bg-gradient-to-r from-indigo-50 to-purple-50 border border-indigo-200 rounded-2xl p-5"
          >
            <div className="flex items-center gap-2 mb-1">
              <Trophy size={18} className="text-amber-500" />
              <span className="text-base font-bold text-indigo-800">
                Winner: {displayName(arbitration.winner)}
              </span>
            </div>
            <p className="text-sm text-gray-600 mb-4">{arbitration.reason}</p>

            {/* Score table */}
            <div className="overflow-x-auto">
              <table className="w-full text-xs border-collapse">
                <thead>
                  <tr className="text-gray-500">
                    <th className="text-left py-1.5 pr-4 font-medium">Model</th>
                    <th className="text-right pr-3 font-medium">Citation</th>
                    <th className="text-right pr-3 font-medium">Length</th>
                    <th className="text-right pr-3 font-medium">Keywords</th>
                    <th className="text-right font-medium">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {models.map(model => {
                    const s = arbitration.scores[model]
                    const won = arbitration.winner === model
                    return (
                      <tr
                        key={model}
                        className={won ? 'bg-indigo-100 rounded-lg font-semibold' : ''}
                      >
                        <td className="py-1.5 pr-4 font-mono">
                          {displayName(model)}
                          {won && (
                            <span className="ml-1.5 text-[10px] bg-amber-400 text-amber-900 px-1 py-0.5 rounded">
                              ★
                            </span>
                          )}
                        </td>
                        <td className="text-right pr-3 text-gray-700">{Math.round(s.citation_score * 100)}%</td>
                        <td className="text-right pr-3 text-gray-700">{Math.round(s.length_score * 100)}%</td>
                        <td className="text-right pr-3 text-gray-700">{Math.round(s.keyword_score * 100)}%</td>
                        <td className={`text-right font-bold ${won ? 'text-indigo-700' : 'text-gray-700'}`}>
                          {Math.round(s.total * 100)}%
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
