import { useState, useRef, useEffect, useCallback } from 'react'
import { MessageSquare, Loader2, Send, Zap } from 'lucide-react'
import { motion } from 'motion/react'
import ReactMarkdown from 'react-markdown'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { streamQuery, streamMultiQuery, fetchModels } from '../api'
import type { Message, MultiMessage } from '../types'
import SourcesPanel from '../components/SourcesPanel'
import TrustScorePanel from '../components/TrustScorePanel'
import ModelSelector from '../components/ModelSelector'
import MultiModelResponse from '../components/MultiModelResponse'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export default function ChatPage() {
  const [messages, setMessages] = useState<(Message | MultiMessage)[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const [compareMode, setCompareMode] = useState(false)
  const [availableModels, setAvailableModels] = useState<string[]>([])
  const [selectedModels, setSelectedModels] = useState<string[]>([])
  const [modelsLoading, setModelsLoading] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  // Load available models when compare mode is first enabled
  useEffect(() => {
    if (compareMode && availableModels.length === 0) {
      setModelsLoading(true)
      fetchModels()
        .then(setAvailableModels)
        .catch(() => setAvailableModels([]))
        .finally(() => setModelsLoading(false))
    }
  }, [compareMode])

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
            prev.map(m => m.id === assistantId ? { ...m, content: (m as Message).content + token } : m)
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
        (trustScore) => {
          setMessages(prev =>
            prev.map(m => m.id === assistantId ? { ...m, trustScore } : m)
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

  const handleCompareMessage = useCallback(async () => {
    if (!input.trim() || streaming || selectedModels.length < 2) return

    const question = input
    const userMsg: Message = { id: crypto.randomUUID(), role: 'user', content: question }
    const multiId = crypto.randomUUID()
    const multiMsg: MultiMessage = {
      id: multiId,
      role: 'assistant',
      isMulti: true,
      question,
      models: selectedModels,
      responses: Object.fromEntries(
        selectedModels.map(m => [m, { model: m, content: '', done: false }])
      ),
    }

    setMessages(prev => [...prev, userMsg, multiMsg])
    setInput('')
    setStreaming(true)

    const updateMulti = (updater: (mm: MultiMessage) => MultiMessage) => {
      setMessages(prev =>
        prev.map(m => m.id === multiId ? updater(m as MultiMessage) : m)
      )
    }

    try {
      await streamMultiQuery(question, selectedModels, {
        onSources: (sources) => updateMulti(mm => ({ ...mm, sources })),
        onTrustScore: (trustScore) => updateMulti(mm => ({ ...mm, trustScore })),
        onModelStart: (model) => updateMulti(mm => ({
          ...mm,
          responses: { ...mm.responses, [model]: { model, content: '', done: false } },
        })),
        onModelToken: (model, token) => updateMulti(mm => {
          const existing = mm.responses[model] ?? { model, content: '', done: false }
          return {
            ...mm,
            responses: { ...mm.responses, [model]: { ...existing, content: existing.content + token } },
          }
        }),
        onModelDone: (model) => updateMulti(mm => ({
          ...mm,
          responses: { ...mm.responses, [model]: { ...mm.responses[model], done: true } },
        })),
        onModelError: (model, error) => updateMulti(mm => ({
          ...mm,
          responses: { ...mm.responses, [model]: { ...mm.responses[model], done: true, error } },
        })),
        onArbitration: (arbitration) => updateMulti(mm => ({ ...mm, arbitration })),
        onDone: () => setStreaming(false),
        onError: (error) => {
          updateMulti(mm => ({
            ...mm,
            responses: Object.fromEntries(
              selectedModels.map(model => [model, { model, content: `Error: ${error}`, done: true, error }])
            ),
          }))
          setStreaming(false)
        },
      })
    } catch {
      setStreaming(false)
    }
  }, [input, streaming, selectedModels])

  const handleSend = compareMode ? handleCompareMessage : handleSendMessage
  const sendDisabled = !input.trim() || streaming || (compareMode && selectedModels.length < 2)

  return (
    <motion.div
      key="chat"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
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

        {messages.map((msg) => {
          // Multi-model compare response
          if ('isMulti' in msg && msg.isMulti) {
            return (
              <div key={msg.id} className="w-full">
                <MultiModelResponse message={msg} />
              </div>
            )
          }

          // Standard single-model message
          const singleMsg = msg as Message
          return (
            <div
              key={singleMsg.id}
              className={cn('flex gap-4', singleMsg.role === 'user' ? 'justify-end' : 'justify-start')}
            >
              <div className="max-w-[80%]">
                <div
                  className={cn(
                    'rounded-2xl p-4 shadow-sm',
                    singleMsg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-white border border-[#E1E3E1] text-gray-800 rounded-tl-none'
                  )}
                >
                  {singleMsg.role === 'assistant' ? (
                    <div className="prose prose-sm max-w-none">
                      <ReactMarkdown>{singleMsg.content || ' '}</ReactMarkdown>
                    </div>
                  ) : (
                    <p className="text-sm whitespace-pre-wrap">{singleMsg.content}</p>
                  )}
                </div>
                {singleMsg.role === 'assistant' && singleMsg.trustScore && (
                  <TrustScorePanel trustScore={singleMsg.trustScore} />
                )}
                {singleMsg.role === 'assistant' && singleMsg.sources && singleMsg.sources.length > 0 && (
                  <SourcesPanel sources={singleMsg.sources} />
                )}
              </div>
            </div>
          )
        })}

        {streaming && messages.length > 0 && (() => {
          const last = messages[messages.length - 1]
          if ('isMulti' in last) return null
          return (last as Message).content === '' ? (
            <div className="flex gap-4 justify-start">
              <div className="bg-white border border-[#E1E3E1] rounded-2xl rounded-tl-none p-4 shadow-sm flex items-center gap-2">
                <Loader2 size={16} className="animate-spin text-indigo-600" />
                <span className="text-sm text-gray-500">Processing knowledge...</span>
              </div>
            </div>
          ) : null
        })()}

        <div ref={chatEndRef} />
      </div>

      {/* Input area */}
      <div className="sticky bottom-0 bg-[#F8F9FA] pt-4 pb-8">
        {/* Model selector (compare mode) */}
        {compareMode && (
          <div className="max-w-3xl mx-auto mb-3 px-1">
            <ModelSelector
              availableModels={availableModels}
              selectedModels={selectedModels}
              onChange={setSelectedModels}
              loading={modelsLoading}
            />
          </div>
        )}

        <div className="relative max-w-3xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
            placeholder={compareMode ? 'Ask to compare across models...' : 'Ask anything about your documents...'}
            className="w-full pl-6 pr-28 py-4 bg-white border border-[#E1E3E1] rounded-2xl shadow-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent transition-all outline-none"
            disabled={streaming}
          />

          {/* Compare toggle */}
          <button
            onClick={() => setCompareMode(prev => !prev)}
            title={compareMode ? 'Exit compare mode' : 'Compare models side-by-side'}
            className={cn(
              'absolute right-14 top-1/2 -translate-y-1/2 p-2 rounded-xl transition-all flex items-center gap-1',
              compareMode
                ? 'bg-amber-100 text-amber-700 hover:bg-amber-200'
                : 'bg-gray-100 text-gray-500 hover:bg-gray-200'
            )}
          >
            <Zap size={16} />
            <span className="hidden sm:inline text-xs font-medium">
              {compareMode ? 'Single' : 'Compare'}
            </span>
          </button>

          {/* Send button */}
          <button
            onClick={handleSend}
            disabled={sendDisabled}
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
          >
            <Send size={20} />
          </button>
        </div>

        <p className="text-center text-[10px] text-gray-400 mt-3 uppercase tracking-widest font-semibold">
          {compareMode
            ? `Compare mode • ${selectedModels.length} model${selectedModels.length !== 1 ? 's' : ''} selected • Local & Private`
            : 'Powered by Ollama (llama3.2) \u2022 Local & Private'
          }
        </p>
      </div>
    </motion.div>
  )
}
