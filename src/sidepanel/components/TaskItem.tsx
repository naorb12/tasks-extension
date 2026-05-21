import { useState } from 'react'
import type { Task } from '../../types/tasks'

interface Props {
  task: Task;
  onComplete: (taskId: string) => Promise<void>;
  isSubtask?: boolean;
}

export default function TaskItem({ task, onComplete, isSubtask = false }: Props) {
  const [completing, setCompleting] = useState(false)

  async function handleComplete() {
    if (completing) return
    setCompleting(true)
    await onComplete(task.id)
  }

  return (
    <>
      <div className={`task-item${isSubtask ? ' subtask' : ''}`}>
        <button
          className={`task-checkbox${completing ? ' completing' : ''}`}
          onClick={handleComplete}
          title="Mark complete"
        >
          {completing && (
            <svg width="12" height="12" viewBox="0 0 24 24" fill="white">
              <path d="M9 16.17L4.83 12l-1.42 1.41L9 19 21 7l-1.41-1.41L9 16.17z"/>
            </svg>
          )}
        </button>
        <span className="task-title">{task.title}</span>
      </div>
      {task.subtasks?.map((sub) => (
        <TaskItem key={sub.id} task={sub} onComplete={onComplete} isSubtask />
      ))}
    </>
  )
}
