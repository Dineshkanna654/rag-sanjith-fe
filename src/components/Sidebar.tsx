import { useCallback } from 'react'
import FileUpload from './FileUpload'
import FileList from './FileList'
import { ingestFile } from '../api'
import type { UploadedFile } from '../types'

interface Props {
  files: UploadedFile[]
  setFiles: React.Dispatch<React.SetStateAction<UploadedFile[]>>
}

export default function Sidebar({ files, setFiles }: Props) {
  const uploading = files.some((f) => f.status === 'uploading')

  const handleFileSelect = useCallback(
    async (file: File) => {
      const idx = files.length
      setFiles((prev) => [...prev, { name: file.name, status: 'uploading' }])

      try {
        const result = await ingestFile(file)
        setFiles((prev) =>
          prev.map((f, i) =>
            i === idx ? { ...f, status: 'success', message: result.message } : f,
          ),
        )
      } catch (err) {
        setFiles((prev) =>
          prev.map((f, i) =>
            i === idx
              ? {
                  ...f,
                  status: 'error',
                  message: err instanceof Error ? err.message : 'Upload failed',
                }
              : f,
          ),
        )
      }
    },
    [files.length, setFiles],
  )

  return (
    <aside className="flex w-72 shrink-0 flex-col gap-4 border-r border-gray-200 bg-gray-50 p-4">
      <h2 className="text-lg font-semibold text-gray-800">Documents</h2>
      <FileUpload onFileSelect={handleFileSelect} disabled={uploading} />
      <FileList files={files} />
    </aside>
  )
}
