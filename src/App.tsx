import React, { useState, useEffect, useRef, useCallback, type FormEvent } from 'react'
import {
  FileText,
  MessageSquare,
  Database,
  Trash2,
  Send,
  Loader2,
  ChevronRight,
  Search,
  Settings,
  Shield,
  Activity,
  FileUp,
  LogOut,
} from 'lucide-react'
import { motion, AnimatePresence } from 'motion/react'
import ReactMarkdown from 'react-markdown'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { streamQuery, ingestFile } from './api'
import type { Source } from './types'
import SourcesPanel from './components/SourcesPanel'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const API_BASE = 'http://localhost:8000'

interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
}

interface UploadedFile {
  name: string
  status: 'uploading' | 'success' | 'error'
  message?: string
  size?: number
  addedAt: string
}

// ─── Login Screen ────────────────────────────────────────────────────
function LoginScreen({ onLogin }: { onLogin: (u: string) => void }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const res = await fetch(`${API_BASE}/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      })
      if (!res.ok) {
        const err = await res.json()
        throw new Error(err.detail || 'Login failed')
      }
      const data = await res.json()
      onLogin(data.username)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-screen items-center justify-center bg-[#F8F9FA]">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-sm"
      >
        <div className="text-center mb-8">
          <div className="w-14 h-14 bg-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-4">
            <Shield size={28} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 tracking-tight">Enterprise RAG</h1>
          <p className="text-gray-500 text-sm mt-1">Enterprise Intelligence Platform</p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E1E3E1] shadow-sm p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Username
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                placeholder="Enter username"
                required
                disabled={loading}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Password
              </label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-3 bg-gray-50 border border-[#E1E3E1] rounded-xl text-sm text-gray-900 placeholder-gray-400 focus:ring-2 focus:ring-indigo-500 focus:border-transparent outline-none transition-all"
                placeholder="Enter password"
                required
                disabled={loading}
              />
            </div>

            {error && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                className="text-sm text-red-500 bg-red-50 px-4 py-2 rounded-lg"
              >
                {error}
              </motion.p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  Authenticating...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>
        </div>

        <p className="text-center text-[10px] text-gray-400 mt-6 uppercase tracking-widest font-semibold">
          Powered by Ollama + LangChain
        </p>
      </motion.div>
    </div>
  )
}

// ─── Main App ────────────────────────────────────────────────────────
export default function App() {
  const [user, setUser] = useState<string | null>(null)
  const [documents, setDocuments] = useState<UploadedFile[]>([])
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [isUploading, setIsUploading] = useState(false)
  const [streaming, setStreaming] = useState(false)
  const [activeTab, setActiveTab] = useState<'chat' | 'documents' | 'analytics'>('chat')
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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

  const handleSendMessage = useCallback(async () => {
    if (!input.trim() || streaming) return

    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: input }
    const assistantId = crypto.randomUUID()
    const assistantMsg: Message = { id: assistantId, role: 'assistant', content: '' }

    setMessages(prev => [...prev, userMsg, assistantMsg])
    setInput('')
    setStreaming(true)

    try {
      await streamQuery(
        input,
        (token) => {
          setMessages(prev =>
            prev.map(m => m.id === assistantId ? { ...m, content: m.content + token } : m)
          )
        },
        () => setStreaming(false),
        (error) => {
          setMessages(prev =>
            prev.map(m => m.id === assistantId ? { ...m, content: `Error: ${error}` } : m)
          )
          setStreaming(false)
        },
        (sources) => {
          setMessages(prev =>
            prev.map(m => m.id === assistantId ? { ...m, sources } : m)
          )
        },
      )
    } catch {
      setMessages(prev =>
        prev.map(m => m.id === assistantId ? { ...m, content: 'Error: Failed to connect to server' } : m)
      )
      setStreaming(false)
    }
  }, [input, streaming])

  if (!user) {
    return <LoginScreen onLogin={setUser} />
  }

  const totalSize = documents
    .filter(d => d.status === 'success')
    .reduce((acc, d) => acc + (d.size || 0), 0)

  return (
    <div className="flex h-screen bg-[#F8F9FA] text-[#1A1C1E] font-sans">
      {/* ── Sidebar ──────────────────────────────────────────────────── */}
      <aside className="w-64 bg-white border-r border-[#E1E3E1] flex flex-col shrink-0 hidden md:flex">
        <div className="p-6 flex items-center gap-3">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center text-white">
            <Shield size={20} />
          </div>
          <h1 className="font-bold text-lg tracking-tight">Enterprise RAG</h1>
        </div>

        <nav className="flex-1 px-4 space-y-2">
          <button
            onClick={() => setActiveTab('chat')}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
              activeTab === 'chat' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-500 hover:bg-gray-50'
            )}
          >
            <MessageSquare size={20} />
            <span>AI Assistant</span>
          </button>
          <button
            onClick={() => setActiveTab('documents')}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
              activeTab === 'documents' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-500 hover:bg-gray-50'
            )}
          >
            <Database size={20} />
            <span>Knowledge Base</span>
          </button>
          <button
            onClick={() => setActiveTab('analytics')}
            className={cn(
              'w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all',
              activeTab === 'analytics' ? 'bg-indigo-50 text-indigo-700 font-medium' : 'text-gray-500 hover:bg-gray-50'
            )}
          >
            <Activity size={20} />
            <span>System Health</span>
          </button>
        </nav>

        <div className="p-4 border-t border-[#E1E3E1] space-y-3">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-semibold text-gray-400 uppercase tracking-wider">Storage</span>
              <span className="text-xs font-medium text-gray-600">
                {(totalSize / 1024 / 1024).toFixed(1)} MB
              </span>
            </div>
            <div className="w-full h-1.5 bg-gray-200 rounded-full overflow-hidden">
              <div className="h-full bg-indigo-500 rounded-full transition-all" style={{ width: `${Math.min((totalSize / 1024 / 1024 / 100) * 100, 100)}%` }} />
            </div>
          </div>
          <button
            onClick={() => setUser(null)}
            className="w-full flex items-center gap-3 px-4 py-2 text-gray-500 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all text-sm"
          >
            <LogOut size={16} />
            <span>Sign out ({user})</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content ─────────────────────────────────────────────── */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {/* Header */}
        <header className="h-16 bg-white border-b border-[#E1E3E1] flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2 text-sm text-gray-500">
            {/* Mobile nav */}
            <button
              className="md:hidden mr-2 p-1"
              onClick={() => setActiveTab(activeTab === 'chat' ? 'documents' : activeTab === 'documents' ? 'analytics' : 'chat')}
            >
              <Shield size={20} className="text-indigo-600" />
            </button>
            <span>Workspace</span>
            <ChevronRight size={14} />
            <span className="text-gray-900 font-medium capitalize">
              {activeTab === 'chat' ? 'AI Assistant' : activeTab === 'documents' ? 'Knowledge Base' : 'System Health'}
            </span>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative hidden sm:block">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={16} />
              <input
                type="text"
                placeholder="Search documents..."
                className="pl-10 pr-4 py-2 bg-gray-100 border-none rounded-full text-sm w-64 focus:ring-2 focus:ring-indigo-500 transition-all outline-none"
              />
            </div>
            <button className="p-2 text-gray-500 hover:bg-gray-100 rounded-full transition-all">
              <Settings size={20} />
            </button>
            <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-500 flex items-center justify-center text-white text-xs font-bold">
              {user.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        {/* Content Area */}
        <div className="flex-1 overflow-y-auto p-8">
          <AnimatePresence mode="wait">
            {/* ──── CHAT TAB ──── */}
            {activeTab === 'chat' && (
              <motion.div
                key="chat"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                className="max-w-4xl mx-auto h-full flex flex-col"
              >
                <div className="flex-1 space-y-6 mb-8">
                  {messages.length === 0 && (
                    <div className="h-full flex flex-col items-center justify-center text-center space-y-4 opacity-50">
                      <div className="w-16 h-16 bg-indigo-100 rounded-2xl flex items-center justify-center text-indigo-600">
                        <MessageSquare size={32} />
                      </div>
                      <div>
                        <h3 className="text-xl font-semibold text-gray-900">Enterprise Intelligence</h3>
                        <p className="text-gray-500 max-w-xs mx-auto">
                          Ask questions about your uploaded documents and get instant, contextual answers.
                        </p>
                      </div>
                    </div>
                  )}
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className={cn('flex gap-4', msg.role === 'user' ? 'justify-end' : 'justify-start')}
                    >
                      <div className="max-w-[80%]">
                        <div
                          className={cn(
                            'rounded-2xl p-4 shadow-sm',
                            msg.role === 'user'
                              ? 'bg-indigo-600 text-white rounded-tr-none'
                              : 'bg-white border border-[#E1E3E1] text-gray-800 rounded-tl-none'
                          )}
                        >
                          {msg.role === 'assistant' ? (
                            <div className="prose prose-sm max-w-none">
                              <ReactMarkdown>{msg.content || ' '}</ReactMarkdown>
                            </div>
                          ) : (
                            <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
                          )}
                        </div>
                        {msg.role === 'assistant' && msg.sources && msg.sources.length > 0 && (
                          <SourcesPanel sources={msg.sources} />
                        )}
                      </div>
                    </div>
                  ))}
                  {streaming && messages.length > 0 && messages[messages.length - 1].content === '' && (
                    <div className="flex gap-4 justify-start">
                      <div className="bg-white border border-[#E1E3E1] rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-2">
                        <Loader2 size={16} className="animate-spin text-indigo-600" />
                        <span className="text-sm text-gray-500">Processing knowledge...</span>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>

                {/* Input */}
                <div className="sticky bottom-0 bg-[#F8F9FA] pt-4 pb-8">
                  <div className="relative max-w-3xl mx-auto">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSendMessage()}
                      placeholder="Ask anything about your documents..."
                      className="w-full pl-6 pr-16 py-4 bg-white border border-[#E1E3E1] rounded-2xl shadow-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
                      disabled={streaming}
                    />
                    <button
                      onClick={handleSendMessage}
                      disabled={!input.trim() || streaming}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                    >
                      <Send size={20} />
                    </button>
                  </div>
                  <p className="text-center text-[10px] text-gray-400 mt-3 uppercase tracking-widest font-semibold">
                    Powered by Ollama (llama3.2) &bull; Local & Private
                  </p>
                </div>
              </motion.div>
            )}

            {/* ──── DOCUMENTS TAB ──── */}
            {activeTab === 'documents' && (
              <motion.div
                key="docs"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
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
                                <p className="font-medium text-gray-500">No documents yet</p>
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
              </motion.div>
            )}

            {/* ──── ANALYTICS TAB ──── */}
            {activeTab === 'analytics' && (
              <motion.div
                key="analytics"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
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
                    <div className="text-3xl font-bold text-gray-900">
                      {documents.filter(d => d.status === 'success').length}
                    </div>
                    <p className="mt-2 text-xs text-gray-400">
                      {documents.filter(d => d.status === 'success').length} active documents in vector store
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
                    <h3 className="text-sm font-semibold text-gray-900 mb-4">Session Activity</h3>
                    <div className="space-y-3">
                      {[
                        ['Total Messages', `${messages.length}`],
                        ['User Queries', `${messages.filter(m => m.role === 'user').length}`],
                        ['AI Responses', `${messages.filter(m => m.role === 'assistant').length}`],
                        ['Documents Uploaded', `${documents.length}`],
                        ['Successful Uploads', `${documents.filter(d => d.status === 'success').length}`],
                        ['Logged in as', user],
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
            )}
          </AnimatePresence>
        </div>
      </main>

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
    </div>
  )
}
