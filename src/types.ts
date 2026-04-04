export interface Source {
  id: number
  score: number
  content: string
  metadata: {
    source: string
    page?: number
  }
}

export interface TrustScore {
  retrieval_confidence: number
  source_agreement: number
  coverage_score: number
  score_spread: number
  overall: number
  level: 'high' | 'medium' | 'low'
  source_count: number
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
  trustScore?: TrustScore
}

export interface UploadedFile {
  name: string
  status: 'uploading' | 'success' | 'error'
  message?: string
  size?: number
  addedAt: string
}

export interface KnowledgeBaseDoc {
  id: string
  filename: string
  file_type: string
  chunk_count: number
  created_at: string | null
}

export interface KnowledgeBase {
  id: string
  name: string
  description: string | null
  org_id: string
  document_count: number
  status: string
}

export interface KnowledgeBaseDetail extends KnowledgeBase {
  documents: KnowledgeBaseDoc[]
}

export interface UserOut {
  id: string
  username: string
  email: string | null
  org_id: string | null
  is_active: boolean
  roles: string[]
}

export interface RoleOut {
  id: string
  name: string
  description: string | null
}

export interface OrgOut {
  id: string
  name: string
  slug: string
}

// ─── KB Health ───────────────────────────────────────────────────────

export interface HealthCheck {
  status: 'ok' | 'warning' | 'error'
  [key: string]: unknown
}

export interface HealthReport {
  status: 'healthy' | 'degraded' | 'unhealthy'
  checked_at: string
  summary: { total_documents: number; total_chunks_pg: number; total_chunks_chroma: number }
  checks: Record<string, HealthCheck>
  healable_count: number
}

export interface HealResult {
  healed_at: string
  actions: { type: string; details?: string; chunks_removed?: number; documents_marked?: number }[]
  issues_fixed: number
  issues_remaining: number
  remaining: { type: string; count: number; message: string }[]
}
