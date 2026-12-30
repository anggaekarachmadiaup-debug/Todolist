import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { Trash2, GripVertical, CheckCircle2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { ColumnId, Task } from '@/lib/types';

interface SortableTaskCardProps {
  task: Task;
  column: ColumnId;
  onDelete: (taskId: string) => void;
  onAdvance: (taskId: string) => void;
}

export function SortableTaskCard({ task, column, onDelete, onAdvance }: SortableTaskCardProps) {
  const [confirming, setConfirming] = useState(false);
  const { attributes, listeners, setNodeRef, transform, isDragging } = useSortable({
    id: task.id,
    data: { from: column },
  });

  return (
    <div
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        opacity: isDragging ? 0.5 : 1,
        zIndex: isDragging ? 50 : undefined,
      }}
      className={cn(
        'group relative rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm',
        'transition-[box-shadow,border-color,transform] duration-200 ease-out',
        'hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-md',
        isDragging && 'rotate-2 scale-[1.02] shadow-xl ring-2 ring-slate-300/60'
      )}
    >
      <div className="flex items-start gap-2">
        {/* Checklist / advance button — only shown for todo and doing columns */}
        {column !== 'done' && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onAdvance(task.id);
            }}
            aria-label={`Mark task as ${column === 'todo' ? 'in progress' : 'done'}: ${task.title}`}
            className="mt-0.5 shrink-0 rounded-md p-0.5 text-slate-300 opacity-0 transition-all duration-200 hover:bg-emerald-50 hover:text-emerald-500 focus-visible:opacity-100 group-hover:opacity-100"
          >
            <CheckCircle2 className="h-4 w-4" />
          </button>
        )}

        {/* Drag handle */}
        <button
          {...attributes}
          {...listeners}
          aria-label="Drag task"
          className="mt-0.5 cursor-grab touch-none rounded-md p-0.5 text-slate-300 transition-colors hover:text-slate-500 active:cursor-grabbing"
        >
          <GripVertical className="h-4 w-4" />
        </button>

        {/* Task title and description */}
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-snug text-slate-800">{task.title}</p>
          {task.description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{task.description}</p>
          )}
        </div>

        {/* Delete button with two-step confirmation */}
        {confirming ? (
          <div className="flex shrink-0 items-center gap-1">
            <button
              onClick={() => onDelete(task.id)}
              className="rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-600 transition-colors hover:bg-red-100"
            >
              Delete
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="rounded-md px-1.5 py-1 text-xs text-slate-400 transition-colors hover:text-slate-600"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            aria-label={`Delete task: ${task.title}`}
            className="shrink-0 rounded-md p-1 text-slate-300 opacity-0 transition-all duration-200 hover:bg-red-50 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
}
