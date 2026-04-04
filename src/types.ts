export interface Source {
  id: number
  score: number
  content: string
  metadata: {
    source: string
    page?: number
  }
}

export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
  sources?: Source[]
}

export interface UploadedFile {
  name: string
  status: 'uploading' | 'success' | 'error'
  message?: string
}
