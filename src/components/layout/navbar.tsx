import { KanbanSquare } from 'lucide-react';
import type { SyncStatus as SyncStatusType } from '@/hooks/use-board-sync';
import { SyncStatus } from './sync-status';

interface NavbarProps {
  status?: SyncStatusType;
}

export function Navbar({ status }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 bg-white/80 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-slate-900 shadow-sm">
            <KanbanSquare className="h-5 w-5 text-white" />
          </div>
          <div>
            <h1 className="text-base font-semibold leading-tight tracking-tight text-slate-900">
              Flowboard
            </h1>
            <p className="text-xs leading-tight text-slate-400">Simple kanban</p>
          </div>
        </div>
        <SyncStatus status={status ?? 'loading'} />
      </div>
    </header>
  );
}
