import { GripVertical } from 'lucide-react';
import type { Task } from '@/lib/types';

export function TaskOverlayCard({ task }: { task: Task }) {
  return (
    <div className="w-full rotate-2 cursor-grabbing rounded-xl border border-slate-200 bg-white p-4 opacity-95 shadow-2xl ring-2 ring-slate-300/50">
      <div className="flex items-start gap-2">
        <div className="mt-0.5 rounded-md p-0.5 text-slate-300">
          <GripVertical className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium leading-snug text-slate-800">{task.title}</p>
          {task.description && (
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{task.description}</p>
          )}
        </div>
      </div>
    </div>
  );
}
