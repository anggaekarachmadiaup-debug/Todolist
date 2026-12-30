import { useCallback, useEffect, useState } from 'react';
import type { BoardState, ColumnId, Task } from '@/lib/types';
import { createTask } from '@/lib/types';
import { emptyBoard, loadBoard, saveBoard } from '@/lib/storage';

export function useBoard() {
  const [board, setBoard] = useState<BoardState>(() => {
    const loaded = loadBoard();
    return Object.values(loaded).every((tasks) => tasks.length === 0)
      ? seedBoard()
      : loaded;
  });

  useEffect(() => {
    saveBoard(board);
  }, [board]);

  const addTask = useCallback((column: ColumnId, title: string, description?: string) => {
    const task = createTask(title, description);
    setBoard((prev) => ({ ...prev, [column]: [task, ...prev[column]] }));
  }, []);

  const deleteTask = useCallback((column: ColumnId, taskId: string) => {
    setBoard((prev) => ({
      ...prev,
      [column]: prev[column].filter((t) => t.id !== taskId),
    }));
  }, []);

  const moveTask = useCallback(
    (from: ColumnId, to: ColumnId, taskId: string, overIndex?: number) => {
      setBoard((prev) => {
        const task = prev[from].find((t) => t.id === taskId);
        if (!task) return prev;

        const source = prev[from].filter((t) => t.id !== taskId);
        const adjust = overIndex === undefined ? undefined : adjustedIndex(prev[from], taskId, overIndex);

        if (from === to) {
          const target = [...source];
          const insertAt = adjust ?? target.length;
          target.splice(insertAt, 0, task);
          return { ...prev, [from]: target };
        }

        const target = [...prev[to]];
        const insertAt = overIndex === undefined ? target.length : Math.max(0, Math.min(target.length, overIndex));
        target.splice(insertAt, 0, task);
        return { ...prev, [from]: source, [to]: target };
      });
    },
    []
  );

  return { board, addTask, deleteTask, moveTask };
}

// When moving within the same column, the over index refers to positions before removal
function adjustedIndex(column: Task[], taskId: string, overIndex: number): number {
  const originalIndex = column.findIndex((t) => t.id === taskId);
  if (originalIndex === -1 || originalIndex > overIndex) return overIndex;
  return Math.max(0, overIndex - 1);
}

function seedBoard(): BoardState {
  const board = emptyBoard();
  const t = (title: string, description?: string) => {
    const task = createTask(title, description);
    return task;
  };
  board.todo = [
    t('Design landing page', 'Hero section with pricing and FAQ'),
    t('Set up project repository', 'Initialize with TypeScript and Vite'),
  ];
  board.doing = [t('Build kanban board', 'Columns, cards, and drag & drop')];
  board.done = [t('Research competitor apps', 'Looked at Trello and Linear')];
  return board;
}
