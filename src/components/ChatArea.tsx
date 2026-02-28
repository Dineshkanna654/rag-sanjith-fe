import { useCallback } from 'react'
import MessageList from './MessageList'
import ChatInput from './ChatInput'
import { streamQuery } from '../api'
import type { Message } from '../types'

interface Props {
  messages: Message[]
  setMessages: React.Dispatch<React.SetStateAction<Message[]>>
  streaming: boolean
  setStreaming: React.Dispatch<React.SetStateAction<boolean>>
}

export default function ChatArea({
  messages,
  setMessages,
  streaming,
  setStreaming,
}: Props) {
  const handleSend = useCallback(
    async (text: string) => {
      const userMsg: Message = {
        id: crypto.randomUUID(),
        role: 'user',
        content: text,
      }
      const assistantId = crypto.randomUUID()
      const assistantMsg: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
      }

      setMessages((prev) => [...prev, userMsg, assistantMsg])
      setStreaming(true)

      try {
        await streamQuery(
          text,
          (token) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: m.content + token }
                  : m,
              ),
            )
          },
          () => setStreaming(false),
          (error) => {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === assistantId
                  ? { ...m, content: `Error: ${error}` }
                  : m,
              ),
            )
            setStreaming(false)
          },
        )
      } catch {
        setMessages((prev) =>
          prev.map((m) =>
            m.id === assistantId
              ? { ...m, content: 'Error: Failed to connect to server' }
              : m,
          ),
        )
        setStreaming(false)
      }
    },
    [setMessages, setStreaming],
  )

  return (
    <main className="flex flex-1 flex-col bg-gray-100">
      <MessageList messages={messages} />
      <ChatInput onSend={handleSend} disabled={streaming} />
    </main>
  )
}
