import { getSupabaseClient, TaskRow } from './supabase';
import { Task, BoardState, ColumnId, COLUMN_IDS } from './types';

// ---------------------------------------------------------------------------
// Shared types
// ---------------------------------------------------------------------------

export type { BoardState };

export type FetchResult = {
  board: BoardState;
  /** True when Supabase returned zero rows — used to decide whether migration is needed. */
  isEmpty: boolean;
};

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Convert an app-layer Task + placement info into the DB row shape. */
export function taskToRow(task: Task, column: ColumnId, position: number): TaskRow {
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? null,
    column,
    created_at: task.createdAt,
    position,
  };
}

/** Build an empty board with all three columns initialised to empty arrays. */
function emptyBoard(): BoardState {
  return { todo: [], doing: [], done: [] };
}

/** Map a DB row to the app-layer Task shape. */
function rowToTask(row: TaskRow): Task {
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? undefined,
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// fetchAll
// ---------------------------------------------------------------------------

/**
 * Load every task from Supabase and group them into a BoardState.
 *
 * - Returns an empty board (isEmpty: true) when Supabase is unconfigured (null client).
 * - Returns the grouped board (isEmpty: false) when rows exist.
 * - Throws if the Supabase query itself returns an error.
 *
 * Requirements: 4.1, 5.1
 */
export async function fetchAll(): Promise<FetchResult> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return { board: emptyBoard(), isEmpty: true };
  }

  const { data, error } = await supabase
    .from('tasks')
    .select('*')
    .order('column', { ascending: true })
    .order('position', { ascending: true });

  if (error) {
    throw error;
  }

  const rows = data as TaskRow[];

  if (rows.length === 0) {
    return { board: emptyBoard(), isEmpty: true };
  }

  const board = emptyBoard();

  for (const row of rows) {
    const columnId = row.column as ColumnId;
    if (COLUMN_IDS.includes(columnId)) {
      board[columnId].push(rowToTask(row));
    }
  }

  return { board, isEmpty: false };
}

// ---------------------------------------------------------------------------
// insert
// ---------------------------------------------------------------------------

/**
 * Persist a new task to Supabase.
 *
 * - No-ops silently when Supabase is unconfigured (null client).
 * - Throws the Supabase error on failure so the caller can roll back optimistic UI.
 *
 * Requirements: 4.1
 */
export async function insert(task: Task, column: ColumnId, position: number): Promise<void> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return;
  }

  const row = taskToRow(task, column, position);

  const { error } = await supabase.from('tasks').insert(row);

  if (error) {
    throw error;
  }
}

// ---------------------------------------------------------------------------
// remove
// ---------------------------------------------------------------------------

/**
 * Delete a task from Supabase by its ID.
 *
 * - No-ops silently when Supabase is unconfigured (null client).
 * - Throws the Supabase error on failure so the caller can roll back optimistic UI.
 *
 * Requirements: 4.2
 */
export async function remove(taskId: string): Promise<void> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return;
  }

  const { error } = await supabase.from('tasks').delete().eq('id', taskId);

  if (error) {
    throw error;
  }
}

// ---------------------------------------------------------------------------
// updatePosition
// ---------------------------------------------------------------------------

/**
 * Update the column and position of an existing task in Supabase.
 *
 * - No-ops silently when Supabase is unconfigured (null client).
 * - Throws the Supabase error on failure so the caller can roll back optimistic UI.
 *
 * Requirements: 4.3
 */
export async function updatePosition(taskId: string, column: ColumnId, position: number): Promise<void> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return;
  }

  const { error } = await supabase.from('tasks').update({ column, position }).eq('id', taskId);

  if (error) {
    throw error;
  }
}

// ---------------------------------------------------------------------------
// migrateFromLocalStorage
// ---------------------------------------------------------------------------

/**
 * Upload all tasks from a local BoardState to Supabase in one batch upsert.
 *
 * - No-ops silently when Supabase is unconfigured (null client).
 * - No-ops when all three columns are empty (nothing to migrate).
 * - Uses upsert with conflict resolution on `id` so re-running is safe.
 * - Throws the Supabase error on failure so the caller can handle the fallback.
 *
 * Requirements: 3.1
 */
export async function migrateFromLocalStorage(board: BoardState): Promise<void> {
  const supabase = getSupabaseClient();

  if (!supabase) {
    return;
  }

  const rows: TaskRow[] = [];

  for (const column of COLUMN_IDS) {
    const tasks = board[column];
    tasks.forEach((task, index) => {
      rows.push(taskToRow(task, column, index));
    });
  }

  if (rows.length === 0) {
    return;
  }

  const { error } = await supabase.from('tasks').upsert(rows, { onConflict: 'id' });

  if (error) {
    throw error;
  }
}
