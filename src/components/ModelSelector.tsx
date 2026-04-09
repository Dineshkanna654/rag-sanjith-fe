import { Loader2 } from 'lucide-react'

interface Props {
  availableModels: string[]
  selectedModels: string[]
  onChange: (models: string[]) => void
  loading: boolean
}

function displayName(model: string): string {
  return model.replace(/:latest$/, '')
}

export default function ModelSelector({ availableModels, selectedModels, onChange, loading }: Props) {
  const toggle = (model: string) => {
    if (selectedModels.includes(model)) {
      onChange(selectedModels.filter(m => m !== model))
    } else if (selectedModels.length < 3) {
      onChange([...selectedModels, model])
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Loader2 size={14} className="animate-spin" />
        <span>Loading models...</span>
      </div>
    )
  }

  if (availableModels.length === 0) {
    return <p className="text-xs text-gray-400">No models found. Is Ollama running?</p>
  }

  const atMax = selectedModels.length >= 3

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {availableModels.map(model => {
          const isSelected = selectedModels.includes(model)
          const isDisabled = !isSelected && atMax
          return (
            <button
              key={model}
              onClick={() => toggle(model)}
              disabled={isDisabled}
              title={model}
              className={[
                'px-3 py-1.5 rounded-full text-xs font-medium font-mono transition-colors',
                isSelected
                  ? 'bg-indigo-600 text-white'
                  : isDisabled
                    ? 'bg-gray-100 text-gray-300 cursor-not-allowed'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200',
              ].join(' ')}
            >
              {displayName(model)}
            </button>
          )
        })}
      </div>
      <p className="mt-1.5 text-xs text-gray-400">
        {selectedModels.length}/3 selected — select 2 or 3 to compare
      </p>
    </div>
  )
}
