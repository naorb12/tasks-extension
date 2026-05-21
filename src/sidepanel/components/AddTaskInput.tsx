import { useState, type KeyboardEvent } from 'react'

interface Props {
  onAdd: (title: string) => Promise<void>;
}

export default function AddTaskInput({ onAdd }: Props) {
  const [value, setValue] = useState('')
  const [loading, setLoading] = useState(false)

  async function submit() {
    const title = value.trim()
    if (!title || loading) return
    setLoading(true)
    await onAdd(title)
    setValue('')
    setLoading(false)
  }

  function handleKey(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') submit()
  }

  return (
    <div className="add-task-wrapper">
      <div className="add-task-input">
        <input
          type="text"
          placeholder="Add a task"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKey}
          disabled={loading}
        />
        <button className="add-btn" onClick={submit} disabled={!value.trim() || loading}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="white">
            <path d="M19 13H13v6h-2v-6H5v-2h6V5h2v6h6v2z"/>
          </svg>
        </button>
      </div>
    </div>
  )
}
