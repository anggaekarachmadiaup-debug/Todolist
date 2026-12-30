import { useDroppable } from '@dnd-kit/core';
import { SortableContext, verticalListSortingStrategy } from '@dnd-kit/sortable';
import { COLUMN_META } from '@/lib/types';
import type { ColumnId, Task } from '@/lib/types';
import { cn } from '@/lib/utils';
import { SortableTaskCard } from './sortable-task-card';
import { AddTaskForm } from './add-task-form';

interface KanbanColumnProps {
  id: ColumnId;
  tasks: Task[];
  onAdd?: (title: string, description?: string) => void;
  onDelete: (taskId: string) => void;
  onAdvance: (taskId: string) => void;
}

export function KanbanColumn({ id, tasks, onAdd, onDelete, onAdvance }: KanbanColumnProps) {
  const meta = COLUMN_META[id];
  const { setNodeRef, isOver } = useDroppable({ id });

  return (
    <section className="flex h-full min-w-0 flex-col rounded-2xl border border-slate-200/70 bg-slate-100/80 backdrop-blur-sm">
      <header className="flex items-center justify-between px-4 pb-3 pt-4">
        <div className="flex items-center gap-2.5">
          <span className={cn('h-2 w-2 rounded-full', meta.accent)} />
          <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-600">
            {meta.title}
          </h2>
          <span className="rounded-full bg-slate-200/80 px-2 py-0.5 text-xs font-medium text-slate-500">
            {tasks.length}
          </span>
        </div>
      </header>

      <div className="flex min-h-0 flex-1 flex-col px-3">
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          <div
            ref={setNodeRef}
            className={cn(
              'flex-1 space-y-2.5 overflow-y-auto rounded-xl p-1 transition-colors duration-200',
              isOver && 'bg-slate-200/50'
            )}
            style={{ minHeight: '4rem' }}
          >
            {tasks.map((task) => (
              <SortableTaskCard
                key={task.id}
                task={task}
                column={id}
                onDelete={onDelete}
                onAdvance={onAdvance}
              />
            ))}
            {tasks.length === 0 && (
              <div className="flex h-20 items-center justify-center rounded-xl border border-dashed border-slate-300/70 text-sm text-slate-400">
                Drop tasks here
              </div>
            )}
          </div>
        </SortableContext>

        {id === 'todo' && onAdd && (
          <div className="pb-3 pt-3">
            <AddTaskForm onAdd={onAdd} />
          </div>
        )}
      </div>
    </section>
  );
}
