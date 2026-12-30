import type { BoardState } from './types';
import { COLUMN_IDS } from './types';

const STORAGE_KEY = 'kanban-board-v1';

export function emptyBoard(): BoardState {
  return { todo: [], doing: [], done: [] };
}

export function loadBoard(): BoardState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return emptyBoard();
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return emptyBoard();
    const board = emptyBoard();
    for (const col of COLUMN_IDS) {
      const value = (parsed as Record<string, unknown>)[col];
      if (Array.isArray(value)) board[col] = value as BoardState[typeof col];
    }
    return board;
  } catch {
    return emptyBoard();
  }
}

export function saveBoard(board: BoardState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(board));
  } catch {
    // storage unavailable (private mode, quota) - board still works in memory
  }
}
