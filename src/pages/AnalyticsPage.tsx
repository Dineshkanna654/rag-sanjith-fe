import { motion } from 'motion/react'
import KBHealthPanel from '../components/KBHealthPanel'

export default function AnalyticsPage() {
  const user = localStorage.getItem('user') || ''

  return (
    <motion.div
      key="analytics"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto"
    >
      <div className="mb-8">
        <h2 className="text-2xl font-bold text-gray-900">System Health</h2>
        <p className="text-gray-500">Monitor your RAG pipeline performance and status.</p>
      </div>

      {/* KB Health Panel — main feature */}
      <div className="mb-8">
        <KBHealthPanel />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white p-6 rounded-2xl border border-[#E1E3E1] shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Model Configuration</h3>
          <div className="space-y-3">
            {[
              ['LLM Model', 'llama3.2'],
              ['Embedding Model', 'nomic-embed-text'],
              ['Vector Store', 'ChromaDB'],
              ['Chunk Size', '1000 chars'],
              ['Chunk Overlap', '200 chars'],
              ['Top-K Retrieval', '5 documents'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-500">{label}</span>
                <span className="text-sm font-medium text-gray-900 bg-gray-50 px-3 py-1 rounded-lg">{value}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E1E3E1] shadow-sm">
          <h3 className="text-sm font-semibold text-gray-900 mb-4">Session Info</h3>
          <div className="space-y-3">
            {[
              ['Logged in as', user],
              ['Authentication', 'JWT Bearer Token'],
              ['Token Storage', 'localStorage'],
            ].map(([label, value]) => (
              <div key={label} className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0">
                <span className="text-sm text-gray-500">{label}</span>
                <span className="text-sm font-medium text-gray-900 bg-gray-50 px-3 py-1 rounded-lg">{value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </motion.div>
  )
}
