import React, { useState, useEffect, useCallback } from 'react'
import { FileText, Database, Trash2, Loader2, FileUp } from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { ingestFile, fetchKnowledgeBases } from '../api'
import type { UploadedFile, KnowledgeBase } from '../types'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export default function KnowledgeBasePage() {
  const [documents, setDocuments] = useState<UploadedFile[]>([])
  const [knowledgeBases, setKnowledgeBases] = useState<KnowledgeBase[]>([])
  const [kbLoading, setKbLoading] = useState(true)
  const [kbError, setKbError] = useState('')
  const [isUploading, setIsUploading] = useState(false)

  // Fetch knowledge bases on mount
  useEffect(() => {
    let cancelled = false
    async function load() {
      setKbLoading(true)
      setKbError('')
      try {
        const kbs = await fetchKnowledgeBases()
        if (!cancelled) setKnowledgeBases(kbs)
      } catch (err) {
        if (!cancelled) setKbError(err instanceof Error ? err.message : 'Failed to load')
      } finally {
        if (!cancelled) setKbLoading(false)
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (!file) return

    setIsUploading(true)
    const idx = documents.length
    setDocuments(prev => [...prev, {
      name: file.name,
      status: 'uploading',
      size: file.size,
      addedAt: new Date().toISOString(),
    }])

    try {
      const result = await ingestFile(file)
      setDocuments(prev =>
        prev.map((f, i) =>
          i === idx ? { ...f, status: 'success', message: result.message } : f
        )
      )
      // Refresh knowledge bases after successful upload
      try {
        const kbs = await fetchKnowledgeBases()
        setKnowledgeBases(kbs)
      } catch { /* ignore refresh error */ }
    } catch (err) {
      setDocuments(prev =>
        prev.map((f, i) =>
          i === idx ? { ...f, status: 'error', message: err instanceof Error ? err.message : 'Upload failed' } : f
        )
      )
    } finally {
      setIsUploading(false)
      e.target.value = ''
    }
  }, [documents.length])

  const handleDeleteDocument = useCallback((idx: number) => {
    setDocuments(prev => prev.filter((_, i) => i !== idx))
  }, [])

  return (
    <motion.div
      key="docs"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto"
    >
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Knowledge Base</h2>
          <p className="text-gray-500">Manage and index your organizational documents.</p>
        </div>
        <label className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 cursor-pointer transition-all shadow-md">
          <FileUp size={20} />
          <span className="font-medium">Upload Document</span>
          <input
            type="file"
            className="hidden"
            onChange={handleFileUpload}
            accept=".pdf,.docx,.txt"
            disabled={isUploading}
          />
        </label>
      </div>

      {/* Knowledge Bases from API */}
      {kbLoading ? (
        <div className="flex items-center gap-2 text-gray-500 mb-6">
          <Loader2 size={16} className="animate-spin" />
          <span className="text-sm">Loading knowledge bases...</span>
        </div>
      ) : kbError ? (
        <div className="bg-red-50 text-red-700 px-4 py-3 rounded-xl text-sm mb-6">{kbError}</div>
      ) : knowledgeBases.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-8">
          {knowledgeBases.map((kb) => (
            <div key={kb.id} className="bg-white rounded-2xl border border-[#E1E3E1] p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
                  <Database size={20} />
                </div>
                <div className="min-w-0">
                  <div className="font-medium text-gray-900 truncate">{kb.name}</div>
                  {kb.description && (
                    <div className="text-xs text-gray-500 truncate">{kb.description}</div>
                  )}
                </div>
              </div>
              <div className="flex items-center justify-between text-xs text-gray-500">
                <span>{kb.document_count} document{kb.document_count !== 1 ? 's' : ''}</span>
                <span className={cn(
                  'px-2 py-0.5 rounded-full font-medium',
                  kb.status === 'active' ? 'bg-emerald-50 text-emerald-700' : 'bg-gray-100 text-gray-600'
                )}>
                  {kb.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {/* Uploaded Documents Table */}
      <div className="bg-white rounded-2xl border border-[#E1E3E1] overflow-hidden shadow-sm">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="bg-gray-50 border-b border-[#E1E3E1]">
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Document</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Status</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Size</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider">Added</th>
              <th className="px-6 py-4 text-xs font-semibold text-gray-400 uppercase tracking-wider text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E1E3E1]">
            {documents.map((doc, i) => (
              <tr key={`${doc.name}-${i}`} className="hover:bg-gray-50 transition-all group">
                <td className="px-6 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-indigo-50 rounded-lg flex items-center justify-center text-indigo-600 shrink-0">
                      <FileText size={20} />
                    </div>
                    <div className="min-w-0">
                      <div className="font-medium text-gray-900 truncate">{doc.name}</div>
                      <div className="text-xs text-gray-500 uppercase">
                        {doc.name.split('.').pop() || 'DOC'}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4">
                  <span
                    className={cn(
                      'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium',
                      doc.status === 'success'
                        ? 'bg-emerald-50 text-emerald-700'
                        : doc.status === 'uploading'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-red-50 text-red-700'
                    )}
                  >
                    {doc.status === 'success' && (
                      <>
                        <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Ready
                      </>
                    )}
                    {doc.status === 'uploading' && (
                      <>
                        <Loader2 size={12} className="animate-spin" />
                        Processing
                      </>
                    )}
                    {doc.status === 'error' && (
                      <>
                        <div className="w-1.5 h-1.5 rounded-full bg-red-500" />
                        Error
                      </>
                    )}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {doc.size ? `${(doc.size / 1024).toFixed(1)} KB` : '-'}
                </td>
                <td className="px-6 py-4 text-sm text-gray-500">
                  {new Date(doc.addedAt).toLocaleDateString()}
                </td>
                <td className="px-6 py-4 text-right">
                  <button
                    onClick={() => handleDeleteDocument(i)}
                    className="p-2 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-all"
                  >
                    <Trash2 size={18} />
                  </button>
                </td>
              </tr>
            ))}
            {documents.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-16 text-center">
                  <div className="flex flex-col items-center gap-3 text-gray-400">
                    <Database size={40} className="text-gray-300" />
                    <div>
                      <p className="font-medium text-gray-500">No documents uploaded this session</p>
                      <p className="text-sm">Upload your first document to get started.</p>
                    </div>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      {documents.some(d => d.message) && (
        <div className="mt-6 space-y-2">
          {documents.filter(d => d.message).map((d, i) => (
            <div
              key={i}
              className={cn(
                'px-4 py-3 rounded-xl text-sm',
                d.status === 'success' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
              )}
            >
              {d.name}: {d.message}
            </div>
          ))}
        </div>
      )}

      {/* Upload Overlay */}
      <AnimatePresence>
        {isUploading && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="bg-white rounded-3xl shadow-2xl p-8 max-w-sm w-full text-center"
            >
              <div className="w-20 h-20 bg-indigo-50 rounded-full flex items-center justify-center mx-auto mb-6">
                <Loader2 size={40} className="animate-spin text-indigo-600" />
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Indexing Knowledge</h3>
              <p className="text-gray-500 mb-6">
                Our AI is currently chunking and embedding your document for retrieval.
              </p>
              <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                <motion.div
                  className="h-full bg-indigo-600 rounded-full"
                  animate={{ width: ['0%', '100%'] }}
                  transition={{ duration: 2, repeat: Infinity }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
