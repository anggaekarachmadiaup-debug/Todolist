import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface AddTaskFormProps {
  onAdd: (title: string, description?: string) => void;
}

export function AddTaskForm({ onAdd }: AddTaskFormProps) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  const submit = () => {
    const trimmed = title.trim();
    if (!trimmed) return;
    onAdd(trimmed, description.trim() || undefined);
    setTitle('');
    setDescription('');
    setOpen(false);
  };

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className={cn(
          'flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-white/50 py-2.5',
          'text-sm font-medium text-slate-500 transition-all duration-200',
          'hover:border-slate-400 hover:bg-white hover:text-slate-700 hover:shadow-sm'
        )}
      >
        <Plus className="h-4 w-4" />
        Add task
      </button>
    );
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-md">
      <input
        autoFocus
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') submit();
          if (e.key === 'Escape') setOpen(false);
        }}
        placeholder="Task title"
        className="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-200"
      />
      <Textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Add a short description (optional)"
        rows={2}
        className="mt-2 resize-none border-slate-200 bg-slate-50 text-sm focus-visible:ring-2 focus-visible:ring-slate-200"
      />
      <div className="mt-3 flex items-center gap-2">
        <Button onClick={submit} size="sm" className="flex-1 rounded-lg">
          Add task
        </Button>
        <Button
          onClick={() => setOpen(false)}
          size="sm"
          variant="ghost"
          className="rounded-lg text-slate-500"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
