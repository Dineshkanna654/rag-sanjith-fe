import type { Source, KnowledgeBase, KnowledgeBaseDetail } from './types'

const API_BASE = 'http://localhost:8000'

// ─── Token helpers ───────────────────────────────────────────────────

export function getToken(): string | null {
  return localStorage.getItem('token')
}

export function setToken(token: string): void {
  localStorage.setItem('token', token)
}

export function clearToken(): void {
  localStorage.removeItem('token')
}

function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ─── Login ───────────────────────────────────────────────────────────

export async function login(
  username: string,
  password: string,
): Promise<{ access_token: string; token_type: string; username: string }> {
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
  setToken(data.access_token)
  return data
}

// ─── Ingest ──────────────────────────────────────────────────────────

export async function ingestFile(file: File): Promise<{ message: string }> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${API_BASE}/ingest`, {
    method: 'POST',
    headers: authHeaders(),
    body: formData,
  })

  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Upload failed')
  }

  return res.json()
}

// ─── Knowledge Bases ─────────────────────────────────────────────────

export async function fetchKnowledgeBases(): Promise<KnowledgeBase[]> {
  const res = await fetch(`${API_BASE}/knowledge-bases`, {
    headers: authHeaders(),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Failed to fetch knowledge bases')
  }
  return res.json()
}

export async function fetchKnowledgeBase(id: string): Promise<KnowledgeBaseDetail> {
  const res = await fetch(`${API_BASE}/knowledge-bases/${id}`, {
    headers: authHeaders(),
  })
  if (!res.ok) {
    const err = await res.json()
    throw new Error(err.detail || 'Failed to fetch knowledge base')
  }
  return res.json()
}

// ─── Query ───────────────────────────────────────────────────────────

export async function streamQuery(
  question: string,
  onToken: (token: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  onSources?: (sources: Source[]) => void,
): Promise<void> {
  const res = await fetch(
    `${API_BASE}/query?q=${encodeURIComponent(question)}`,
    { headers: authHeaders() },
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
