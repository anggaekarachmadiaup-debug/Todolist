import { useState } from 'react';
import { Toaster } from 'sonner';
import { Navbar } from '@/components/layout/navbar';
import { KanbanBoard } from '@/components/kanban/board';
import type { SyncStatus } from '@/hooks/use-board-sync';

function App() {
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('loading');

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 to-slate-100/60 text-slate-900">
      <Navbar status={syncStatus} />
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">Your board</h2>
          <p className="mt-1 text-sm text-slate-500">
            Drag cards between columns to update their status. Changes save automatically.
          </p>
        </div>
        <KanbanBoard onStatusChange={setSyncStatus} />
      </main>
      <Toaster richColors position="bottom-right" />
    </div>
  );
}

export default App;
