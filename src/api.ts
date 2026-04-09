import type { Source, TrustScore, KnowledgeBase, KnowledgeBaseDetail, UserOut, RoleOut, OrgOut, HealthReport, HealResult, ArbitrationResult } from './types'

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
  localStorage.removeItem('roles')
}

function authHeaders(): Record<string, string> {
  const token = getToken()
  return token ? { Authorization: `Bearer ${token}` } : {}
}

// ─── Login ───────────────────────────────────────────────────────────

export function getRoles(): string[] {
  const raw = localStorage.getItem('roles')
  return raw ? JSON.parse(raw) : []
}

export async function login(
  username: string,
  password: string,
): Promise<{ access_token: string; token_type: string; username: string; roles: string[] }> {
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
  localStorage.setItem('roles', JSON.stringify(data.roles || []))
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

// ─── Admin: Users ────────────────────────────────────────────────────

export async function fetchUsers(): Promise<UserOut[]> {
  const res = await fetch(`${API_BASE}/admin/users`, { headers: authHeaders() })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to fetch users')
  return res.json()
}

export async function createUser(data: {
  username: string
  password: string
  email?: string
  org_id?: string
  role_names?: string[]
}): Promise<UserOut> {
  const res = await fetch(`${API_BASE}/admin/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to create user')
  return res.json()
}

export async function updateUser(
  userId: string,
  data: { email?: string; is_active?: boolean; org_id?: string },
): Promise<UserOut> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to update user')
  return res.json()
}

export async function assignRole(userId: string, roleName: string): Promise<UserOut> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify({ role_name: roleName }),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to assign role')
  return res.json()
}

export async function removeRole(userId: string, roleName: string): Promise<UserOut> {
  const res = await fetch(`${API_BASE}/admin/users/${userId}/roles/${roleName}`, {
    method: 'DELETE',
    headers: authHeaders(),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to remove role')
  return res.json()
}

// ─── Admin: Roles ────────────────────────────────────────────────────

export async function fetchRoles(): Promise<RoleOut[]> {
  const res = await fetch(`${API_BASE}/admin/roles`, { headers: authHeaders() })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to fetch roles')
  return res.json()
}

export async function createRole(data: { name: string; description?: string }): Promise<RoleOut> {
  const res = await fetch(`${API_BASE}/admin/roles`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to create role')
  return res.json()
}

// ─── Admin: Orgs ─────────────────────────────────────────────────────

export async function fetchOrgs(): Promise<OrgOut[]> {
  const res = await fetch(`${API_BASE}/admin/orgs`, { headers: authHeaders() })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to fetch orgs')
  return res.json()
}

export async function createOrg(data: { name: string; slug: string }): Promise<OrgOut> {
  const res = await fetch(`${API_BASE}/admin/orgs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(data),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to create org')
  return res.json()
}

// ─── Multi-LLM Arbitration ───────────────────────────────────────────

export async function fetchModels(): Promise<string[]> {
  const res = await fetch(`${API_BASE}/models`, { headers: authHeaders() })
  if (!res.ok) throw new Error('Failed to fetch models')
  const data = await res.json()
  return data.models as string[]
}

export interface MultiQueryCallbacks {
  onSources: (sources: Source[]) => void
  onTrustScore: (trustScore: TrustScore) => void
  onModelStart: (model: string) => void
  onModelToken: (model: string, token: string) => void
  onModelDone: (model: string) => void
  onModelError: (model: string, error: string) => void
  onArbitration: (result: ArbitrationResult) => void
  onDone: () => void
  onError: (error: string) => void
}

export async function streamMultiQuery(
  question: string,
  models: string[],
  callbacks: MultiQueryCallbacks,
): Promise<void> {
  const params = new URLSearchParams({ q: question, models: models.join(',') })
  const res = await fetch(`${API_BASE}/query/multi?${params}`, { headers: authHeaders() })

  if (!res.ok || !res.body) {
    callbacks.onError('Failed to connect to server')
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
      const raw = line.slice(6)
      try {
        const parsed = JSON.parse(raw)
        switch (parsed.type) {
          case 'sources':       callbacks.onSources(parsed.data); break
          case 'trust_score':   callbacks.onTrustScore(parsed.data); break
          case 'model_start':   callbacks.onModelStart(parsed.model); break
          case 'model_token':   callbacks.onModelToken(parsed.model, parsed.data); break
          case 'model_done':    callbacks.onModelDone(parsed.model); break
          case 'model_error':   callbacks.onModelError(parsed.model, parsed.data); break
          case 'arbitration':   callbacks.onArbitration(parsed.data); break
          case 'done':          callbacks.onDone(); return
          case 'error':         callbacks.onError(parsed.data); return
        }
      } catch { /* skip malformed lines */ }
    }
  }

  callbacks.onDone()
}

// ─── KB Health ───────────────────────────────────────────────────────

export async function fetchKBHealth(): Promise<HealthReport> {
  const res = await fetch(`${API_BASE}/knowledge-bases/health`, { headers: authHeaders() })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to fetch health report')
  return res.json()
}

export async function triggerKBHeal(): Promise<HealResult> {
  const res = await fetch(`${API_BASE}/knowledge-bases/heal`, {
    method: 'POST',
    headers: authHeaders(),
  })
  if (!res.ok) throw new Error((await res.json()).detail || 'Failed to trigger healing')
  return res.json()
}

// ─── Query ───────────────────────────────────────────────────────────

export async function streamQuery(
  question: string,
  onToken: (token: string) => void,
  onDone: () => void,
  onError: (error: string) => void,
  onSources?: (sources: Source[]) => void,
  onTrustScore?: (trustScore: TrustScore) => void,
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
        } else if (parsed.type === 'trust_score' && onTrustScore) {
          onTrustScore(parsed.data)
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
