import { useState, useRef, useEffect, useCallback } from 'react'
import { MessageSquare, Loader2, Send } from 'lucide-react'
import { motion } from 'motion/react'
import ReactMarkdown from 'react-markdown'
import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { streamQuery } from '../api'
import type { Message } from '../types'
import SourcesPanel from '../components/SourcesPanel'
import TrustScorePanel from '../components/TrustScorePanel'

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export default function ChatPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState('')
  const [streaming, setStreaming] = useState(false)
  const chatEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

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
              {msg.role === 'assistant' && msg.trustScore && (
                <TrustScorePanel trustScore={msg.trustScore} />
              )}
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
  )
}
