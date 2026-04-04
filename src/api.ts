import type { Source } from './types'

const API_BASE = 'http://localhost:8000'

export async function ingestFile(file: File): Promise<{ message: string }> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_BASE}/ingest`, {
    method: 'POST',
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Upload failed')
  }

  return res.json()
}

export async function streamQuery(
  question: string,
  onToken: (token: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  onSources?: (sources: Source[]) => void,
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/query?q=${encodeURIComponent(question)}`,
  )

  if (!res.ok || !res.body) {
    onError('Failed to connect to server')
    return
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''

  while (true) {
    const { done, value } = await reader.read()
    if (done) break

    buffer += decoder.decode(value, { stream: true })
    const lines = buffer.split('\n')
    buffer = lines.pop() || ''

    for (const line of lines) {
      if (!line.startsWith('data: ')) continue
      const data = line.slice(6)

      if (data === '[DONE]') {
        onDone()
        return
      }

      try {
        const parsed = JSON.parse(data)
        if (parsed.type === 'sources' && onSources) {
          onSources(parsed.data)
        } else if (parsed.type === 'token') {
          onToken(parsed.data)
        } else if (parsed.type === 'error') {
          onError(parsed.data)
          return
        }
      } catch {
        // Fallback: treat as raw token for backwards compatibility
        onToken(data)
      }
    }
  }

  onDone()
}
