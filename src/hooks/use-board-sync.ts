import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type { BoardState, ColumnId, Task } from '@/lib/types';
import { createTask } from '@/lib/types';
import { loadBoard, saveBoard } from '@/lib/storage';
import { fetchAll, insert, remove, updatePosition, migrateFromLocalStorage } from '@/lib/task-service';

// ---------------------------------------------------------------------------
// Exported types
// ---------------------------------------------------------------------------

export type SyncStatus = 'loading' | 'online' | 'offline' | 'error';

export interface UseBoardSyncReturn {
  board: BoardState;
  status: SyncStatus;
  addTask(column: ColumnId, title: string, description?: string): void;
  deleteTask(column: ColumnId, taskId: string): void;
  moveTask(from: ColumnId, to: ColumnId, taskId: string, overIndex?: number): void;
  advanceTask(taskId: string): void;
}

export type OfflineOpType = 'insert' | 'delete' | 'update';

export interface OfflineOperation {
  id: string;        // unique op id (crypto.randomUUID())
  type: OfflineOpType;
  taskId: string;
  task?: Task;       // present for insert/update
  column?: ColumnId; // present for insert/update
  position?: number; // present for update
  timestamp: number;
}

// ---------------------------------------------------------------------------
// localStorage keys
// ---------------------------------------------------------------------------

const MIGRATION_FLAG_KEY = 'kanban-migrated-v1';
const OFFLINE_QUEUE_KEY = 'kanban-offline-queue-v1';

// ---------------------------------------------------------------------------
// Offline queue helpers
// ---------------------------------------------------------------------------

function loadQueue(): OfflineOperation[] {
  try {
    const raw = localStorage.getItem(OFFLINE_QUEUE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveQueue(queue: OfflineOperation[]): void {
  try {
    localStorage.setItem(OFFLINE_QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // storage unavailable — queue operates in memory only
  }
}

// ---------------------------------------------------------------------------
// moveTask index helper (copied from use-board.ts)
// ---------------------------------------------------------------------------

/** When moving within the same column, the over index refers to positions before removal. */
function adjustedIndex(column: Task[], taskId: string, overIndex: number): number {
  const originalIndex = column.findIndex((t) => t.id === taskId);
  if (originalIndex === -1 || originalIndex > overIndex) return overIndex;
  return Math.max(0, overIndex - 1);
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useBoardSync(): UseBoardSyncReturn {
  // Start from localStorage so the board is never empty on first render (Req 5.1)
  const [board, setBoard] = useState<BoardState>(() => loadBoard());
  const [status, setStatus] = useState<SyncStatus>('loading');

  // Persist board to localStorage whenever it changes
  useEffect(() => {
    saveBoard(board);
  }, [board]);

  // On mount: fetch from Supabase, handle migration flag, set status (Req 5.1, 5.2, 5.3)
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const localBoard = loadBoard(); // capture before fetch (Req 3.1, 3.2)
        const { board: remoteBoard, isEmpty } = await fetchAll();

        if (cancelled) return;

        if (isEmpty) {
          // Supabase is empty — keep the localStorage board as the working state.
          // Run migration if it hasn't been done yet (Req 3.1, 3.2).
          const migrated = localStorage.getItem(MIGRATION_FLAG_KEY);
          if (!migrated) {
            try {
              await migrateFromLocalStorage(localBoard);
              localStorage.setItem(MIGRATION_FLAG_KEY, 'true');
            } catch (err) {
              // Req 3.4: log the error but do NOT set the flag — retry next session
              console.error('[Migration] Gagal migrasi data localStorage ke Supabase:', err);
            }
          }
          setStatus('online');
        } else {
          // Supabase has data — it is the source of truth (Req 3.3)
          setBoard(remoteBoard);
          setStatus('online');
        }
      } catch {
        if (cancelled) return;
        // Fetch failed — stay on localStorage board, signal error (Req 5.3)
        setStatus('error');
      }
    }

    init();

    return () => {
      cancelled = true;
    };
  }, []);

  // Flush offline queue — last-write-wins deduplication (Req 6.3, 6.5)
  // Returns true if at least one operation was processed, false if queue was empty.
  const flushOfflineQueue = useCallback(async (): Promise<boolean> => {
    const queue = loadQueue();
    if (queue.length === 0) return false;

    // Sort by timestamp ascending
    const sorted = [...queue].sort((a, b) => a.timestamp - b.timestamp);

    // Keep only the last operation per taskId
    const lastOpByTask = new Map<string, OfflineOperation>();
    for (const op of sorted) {
      lastOpByTask.set(op.taskId, op);
    }

    // Process deduplicated operations in order
    const ops = Array.from(lastOpByTask.values());
    for (const op of ops) {
      if (op.type === 'insert') {
        await insert(op.task!, op.column!, op.position ?? 0);
      } else if (op.type === 'delete') {
        await remove(op.taskId);
      } else if (op.type === 'update') {
        await updatePosition(op.taskId, op.column!, op.position ?? 0);
      }
    }

    saveQueue([]);
    return true;
  }, []);

  // Connectivity detection (Req 6.1, 6.2)
  useEffect(() => {
    const handleOnline = () => {
      setStatus('online');
      flushOfflineQueue()
        .then((hadPendingOps) => {
          if (hadPendingOps) {
            toast.success('Data berhasil disinkronisasi.');
          }
        })
        .catch((err) => {
          console.error('[flushOfflineQueue] Sync setelah offline gagal:', err);
          toast.error('Gagal sinkronisasi data offline. Silakan coba lagi.');
        });
    };
    const handleOffline = () => setStatus('offline');

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Sync initial state in case the browser was already offline
    if (!navigator.onLine) {
      setStatus('offline');
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [flushOfflineQueue]);

  // ---------------------------------------------------------------------------
  // addTask — optimistic local update; Supabase sync added in task 3.3
  // ---------------------------------------------------------------------------

  const addTask = useCallback((column: ColumnId, title: string, description?: string) => {
    const task = createTask(title, description);

    // Optimistic local update (Req 4.1)
    setBoard((prev) => ({ ...prev, [column]: [task, ...prev[column]] }));

    // Supabase sync — queue when offline, rollback on online failure (Req 4.1, 4.4, 6.1)
    insert(task, column, 0).catch((err) => {
      if (!navigator.onLine) {
        // Queue the operation for later sync (Req 6.1)
        const queue = loadQueue();
        queue.push({
          id: crypto.randomUUID(),
          type: 'insert',
          taskId: task.id,
          task,
          column,
          position: 0,
          timestamp: Date.now(),
        });
        saveQueue(queue);
        return; // keep optimistic UI
      }
      // Online failure — rollback
      setBoard((prev) => ({
        ...prev,
        [column]: prev[column].filter((t) => t.id !== task.id),
      }));
      toast.error('Gagal menyimpan task. Silakan coba lagi.');
      console.error('[addTask] Supabase insert gagal:', err);
    });
  }, []);

  // ---------------------------------------------------------------------------
  // deleteTask — optimistic local update; Supabase sync added in task 3.4
  // ---------------------------------------------------------------------------

  const deleteTask = useCallback((column: ColumnId, taskId: string) => {
    // Capture the task before removing it (needed for rollback)
    let removedTask: Task | undefined;
    let removedIndex: number = 0;

    // Optimistic local update
    setBoard((prev) => {
      removedIndex = prev[column].findIndex((t) => t.id === taskId);
      removedTask = prev[column][removedIndex];
      return {
        ...prev,
        [column]: prev[column].filter((t) => t.id !== taskId),
      };
    });

    // Supabase sync — queue when offline, rollback on online failure (Req 4.2, 4.4, 6.1)
    remove(taskId).catch((err) => {
      if (!navigator.onLine) {
        const queue = loadQueue();
        queue.push({
          id: crypto.randomUUID(),
          type: 'delete',
          taskId,
          timestamp: Date.now(),
        });
        saveQueue(queue);
        return; // keep optimistic UI
      }
      // Online failure — rollback
      if (removedTask) {
        setBoard((prev) => {
          const updated = [...prev[column]];
          updated.splice(removedIndex, 0, removedTask!);
          return { ...prev, [column]: updated };
        });
      }
      toast.error('Gagal menghapus task. Silakan coba lagi.');
      console.error('[deleteTask] Supabase delete gagal:', err);
    });
  }, []);

  // ---------------------------------------------------------------------------
  // moveTask — optimistic local update; Supabase sync added in task 3.5
  // ---------------------------------------------------------------------------

  const moveTask = useCallback(
    (from: ColumnId, to: ColumnId, taskId: string, overIndex?: number) => {
      setBoard((prev) => {
        const prevBoard = prev; // capture for rollback closure

        const task = prev[from].find((t) => t.id === taskId);
        if (!task) return prev;

        const source = prev[from].filter((t) => t.id !== taskId);
        const adjust =
          overIndex === undefined ? undefined : adjustedIndex(prev[from], taskId, overIndex);

        let nextBoard: BoardState;
        if (from === to) {
          const target = [...source];
          const insertAt = adjust ?? target.length;
          target.splice(insertAt, 0, task);
          nextBoard = { ...prev, [from]: target };
        } else {
          const target = [...prev[to]];
          const insertAt =
            overIndex === undefined ? target.length : Math.max(0, Math.min(target.length, overIndex));
          target.splice(insertAt, 0, task);
          nextBoard = { ...prev, [from]: source, [to]: target };
        }

        // Fire Supabase updates for affected columns (Req 4.3, 4.4)
        const affectedColumns = from === to ? [from] : [from, to];
        const updates = affectedColumns.flatMap((col) =>
          nextBoard[col].map((t, idx) => updatePosition(t.id, col, idx))
        );

        Promise.all(updates).catch((err) => {
          if (!navigator.onLine) {
            const queue = loadQueue();
            // Enqueue a position update for every task in affected columns
            affectedColumns.forEach((col) => {
              nextBoard[col].forEach((t, idx) => {
                queue.push({
                  id: crypto.randomUUID(),
                  type: 'update',
                  taskId: t.id,
                  task: t,
                  column: col,
                  position: idx,
                  timestamp: Date.now(),
                });
              });
            });
            saveQueue(queue);
            return; // keep optimistic UI
          }
          // Online failure — rollback
          setBoard(prevBoard);
          toast.error('Gagal memperbarui posisi task. Silakan coba lagi.');
          console.error('[moveTask] Supabase updatePosition gagal:', err);
        });

        return nextBoard;
      });
    },
    []
  );

  // ---------------------------------------------------------------------------
  // advanceTask — moves a task one step forward (todo→doing, doing→done)
  // ---------------------------------------------------------------------------

  const advanceTask = useCallback(
    (taskId: string) => {
      const NEXT: Partial<Record<ColumnId, ColumnId>> = {
        todo: 'doing',
        doing: 'done',
      };
      const from = (['todo', 'doing', 'done'] as ColumnId[]).find((col) =>
        board[col].some((t) => t.id === taskId)
      );
      if (!from) return;
      const to = NEXT[from];
      if (!to) return;
      moveTask(from, to, taskId);
    },
    [board, moveTask]
  );

  return { board, status, addTask, deleteTask, moveTask, advanceTask };
}

// Re-export queue helpers so task 3.2–4.3 can use them without re-implementing
export { loadQueue, saveQueue, MIGRATION_FLAG_KEY, OFFLINE_QUEUE_KEY };
