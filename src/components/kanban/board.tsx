import { useState } from 'react';
import {
  DndContext,
  DragOverlay,
  PointerSensor,
  closestCorners,
  useSensor,
  useSensors,
  type DragEndEvent,
  type DragOverEvent,
  type DragStartEvent,
} from '@dnd-kit/core';
import { useBoard } from '@/hooks/use-board';
import type { ColumnId, Task } from '@/lib/types';
import { COLUMN_IDS } from '@/lib/types';
import { KanbanColumn } from './column';
import { TaskOverlayCard } from './task-overlay-card';

export function KanbanBoard() {
  const { board, addTask, deleteTask, moveTask } = useBoard();
  const [activeTask, setActiveTask] = useState<Task | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } })
  );

  const findColumnOf = (overId: string): ColumnId | undefined => {
    const asColumn = COLUMN_IDS.find((c) => c === overId);
    if (asColumn) return asColumn;
    return COLUMN_IDS.find((c) => board[c].some((t) => t.id === overId));
  };

  const handleDragStart = (event: DragStartEvent) => {
    const all = COLUMN_IDS.flatMap((col) => board[col]);
    setActiveTask(all.find((t) => t.id === event.active.id) ?? null);
  };

  const handleDragOver = (event: DragOverEvent) => {
    const { active, over } = event;
    if (!over) return;
    const from = active.data.current?.from as ColumnId | undefined;
    const target = findColumnOf(String(over.id));
    if (!from || !target || from === target) return;

    const targetTasks = board[target];
    const overIndex = targetTasks.findIndex((t) => t.id === String(over.id));
    moveTask(from, target, String(active.id), overIndex === -1 ? undefined : overIndex);
  };

  const handleDragEnd = (event: DragEndEvent) => {
    setActiveTask(null);
    const { active, over } = event;
    if (!over) return;
    const activeId = String(active.id);
    const overId = String(over.id);
    const from = active.data.current?.from as ColumnId | undefined;
    if (!from) return;

    const column = findColumnOf(overId);
    if (!column) return;
    if (column === from && activeId === overId) return;

    const columnTasks = board[column];
    const overIndex = columnTasks.findIndex((t) => t.id === overId);
    moveTask(from, column, activeId, overIndex === -1 ? undefined : overIndex);
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragOver={handleDragOver}
      onDragEnd={handleDragEnd}
      onDragCancel={() => setActiveTask(null)}
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {COLUMN_IDS.map((col) => (
          <KanbanColumn
            key={col}
            id={col}
            tasks={board[col]}
            onAdd={(title, description) => addTask(col, title, description)}
            onDelete={(taskId) => deleteTask(col, taskId)}
          />
        ))}
      </div>

      <DragOverlay dropAnimation={{ duration: 200, easing: 'cubic-bezier(0.18, 0.67, 0.6, 1.22)' }}>
        {activeTask ? <TaskOverlayCard task={activeTask} /> : null}
      </DragOverlay>
    </DndContext>
  );
}
