import type { TaskList } from '../../types/tasks'

interface Props {
  lists: TaskList[];
  selectedId: string;
  onChange: (id: string) => void;
}

export default function TaskListDropdown({ lists, selectedId, onChange }: Props) {
  return (
    <div className="dropdown-wrapper">
      <select
        className="dropdown"
        value={selectedId}
        onChange={(e) => onChange(e.target.value)}
      >
        {lists.map((list) => (
          <option key={list.id} value={list.id}>
            {list.title}
          </option>
        ))}
      </select>
    </div>
  )
}
