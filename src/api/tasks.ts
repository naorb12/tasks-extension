import type { Task, TaskList } from '../types/tasks';

const BASE = 'https://tasks.googleapis.com/tasks/v1';

async function request<T>(path: string, token: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...options?.headers,
    },
  });
  if (res.status === 401) throw new Error('UNAUTHORIZED');
  if (!res.ok) throw new Error(`API error ${res.status}`);
  if (res.status === 204) return undefined as T;
  return res.json() as Promise<T>;
}

export async function getTaskLists(token: string): Promise<TaskList[]> {
  const data = await request<{ items?: TaskList[] }>('/users/@me/lists', token);
  return data.items ?? [];
}

export async function getTasks(token: string, listId: string): Promise<Task[]> {
  const data = await request<{ items?: Task[] }>(
    `/lists/${listId}/tasks?showCompleted=false&showHidden=false`,
    token,
  );
  const items = data.items ?? [];
  const byPosition = (a: Task, b: Task) =>
    (a.position ?? '').localeCompare(b.position ?? '');
  const topLevel = items.filter((t) => !t.parent).sort(byPosition);
  const subtasks = items.filter((t) => t.parent).sort(byPosition);
  return topLevel.map((task) => ({
    ...task,
    subtasks: subtasks.filter((s) => s.parent === task.id),
  }));
}

export async function createTask(token: string, listId: string, title: string): Promise<Task> {
  return request<Task>(`/lists/${listId}/tasks`, token, {
    method: 'POST',
    body: JSON.stringify({ title }),
  });
}

export async function completeTask(token: string, listId: string, taskId: string): Promise<void> {
  await request(`/lists/${listId}/tasks/${taskId}`, token, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'completed' }),
  });
}
