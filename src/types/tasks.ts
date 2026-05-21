export interface TaskList {
  id: string;
  title: string;
}

export interface Task {
  id: string;
  title: string;
  status: 'needsAction' | 'completed';
  parent?: string;
  position?: string;
  notes?: string;
  due?: string;
  completed?: string;
  subtasks?: Task[];
}
