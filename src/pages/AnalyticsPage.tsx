import { Activity, Database, Shield } from 'lucide-react'
import { motion } from 'motion/react'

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

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-white p-6 rounded-2xl border border-[#E1E3E1] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-indigo-50 text-indigo-600 rounded-lg">
              <Activity size={20} />
            </div>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">Optimal</span>
          </div>
          <h3 className="text-sm font-medium text-gray-500 mb-1">Retrieval Latency</h3>
          <div className="text-3xl font-bold text-gray-900">~200ms</div>
          <div className="mt-4 h-12 flex items-end gap-1">
            {[40, 60, 45, 70, 55, 80, 65, 50, 75, 60].map((h, i) => (
              <div key={i} className="flex-1 bg-indigo-100 rounded-t-sm" style={{ height: `${h}%` }} />
            ))}
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E1E3E1] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-purple-50 text-purple-600 rounded-lg">
              <Database size={20} />
            </div>
            <span className="text-xs font-medium text-gray-500">Total Index</span>
          </div>
          <h3 className="text-sm font-medium text-gray-500 mb-1">Documents Indexed</h3>
          <div className="text-3xl font-bold text-gray-900">-</div>
          <p className="mt-2 text-xs text-gray-400">
            Visit Knowledge Base page for details
          </p>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-[#E1E3E1] shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div className="p-2 bg-amber-50 text-amber-600 rounded-lg">
              <Shield size={20} />
            </div>
            <span className="text-xs font-medium text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">Secure</span>
          </div>
          <h3 className="text-sm font-medium text-gray-500 mb-1">Data Privacy</h3>
          <div className="text-3xl font-bold text-gray-900">Local</div>
          <p className="mt-2 text-xs text-gray-400">All models run locally via Ollama</p>
        </div>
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
