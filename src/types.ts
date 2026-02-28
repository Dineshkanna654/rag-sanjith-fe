export interface Message {
  id: string
  role: 'user' | 'assistant'
  content: string
}

export interface UploadedFile {
  name: string
  status: 'uploading' | 'success' | 'error'
  message?: string
}
