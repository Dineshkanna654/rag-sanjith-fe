import type { UploadedFile } from '../types'

interface Props {
  files: UploadedFile[]
}

export default function FileList({ files }: Props) {
  if (files.length === 0) return null

  return (
    <ul className="space-y-2">
      {files.map((f, i) => (
        <li
          key={`${f.name}-${i}`}
          className="flex items-start gap-2 rounded-md bg-white p-2 text-sm shadow-sm"
        >
          {f.status === 'uploading' && (
            <span className="mt-0.5 h-4 w-4 animate-spin rounded-full border-2 border-gray-300 border-t-blue-500 shrink-0" />
          )}
          {f.status === 'success' && (
            <span className="text-green-500 shrink-0">&#10003;</span>
          )}
          {f.status === 'error' && (
            <span className="text-red-500 shrink-0">&#10007;</span>
          )}
          <div className="min-w-0">
            <p className="truncate font-medium text-gray-700">{f.name}</p>
            {f.message && (
              <p
                className={`text-xs ${f.status === 'error' ? 'text-red-500' : 'text-gray-500'}`}
              >
                {f.message}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  )
}
