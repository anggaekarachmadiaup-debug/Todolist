export type ColumnId = 'todo' | 'doing' | 'done';

export interface Task {
  id: string;
  title: string;
  description?: string;
  createdAt: number;
}

export interface BoardState {
  todo: Task[];
  doing: Task[];
  done: Task[];
}

export const COLUMN_IDS: ColumnId[] = ['todo', 'doing', 'done'];

export const COLUMN_META: Record<ColumnId, { title: string; accent: string }> = {
  todo: { title: 'Todo', accent: 'bg-slate-400' },
  doing: { title: 'Doing', accent: 'bg-amber-400' },
  done: { title: 'Done', accent: 'bg-emerald-400' },
};

export function createTask(title: string, description?: string): Task {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
    title,
    description: description?.trim() || undefined,
    createdAt: Date.now(),
  };
}
