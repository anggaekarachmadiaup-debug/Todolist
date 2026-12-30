# Design Document: Supabase Integration

## Overview

Fitur ini menggantikan penyimpanan `localStorage`-only dengan sinkronisasi dua arah ke Supabase. Arsitekturnya mempertahankan `localStorage` sebagai cache lokal (untuk offline support) dan menambahkan layer Supabase sebagai sumber kebenaran di cloud. Perubahan dilakukan secara **optimistic** — UI diperbarui langsung, kemudian disinkronisasi ke server di latar belakang.

**Keputusan desain utama:**

- `localStorage` tetap digunakan sebagai cache offline, bukan dihapus.
- Hook `useBoard` direfaktor menjadi `useBoardSync` yang menangani state lokal dan operasi async Supabase sekaligus.
- Semua akses Supabase dienkapsulasi dalam satu modul `src/lib/supabase.ts` dan service layer `src/lib/task-service.ts`, sehingga komponen tidak menyentuh Supabase secara langsung.
- Offline queue disimpan di `localStorage` untuk bertahan jika browser ditutup saat offline.

## Architecture

```mermaid
flowchart TD
    UI["Komponen React\n(KanbanBoard, Column)"]
    Hook["useBoardSync hook"]
    Service["task-service.ts\n(CRUD + migrasi)"]
    SupabaseLib["supabase.ts\n(Supabase client)"]
    LocalStorage["localStorage\n(cache + offline queue)"]
    Supabase["Supabase\n(PostgreSQL cloud)"]

    UI -->|addTask / deleteTask / moveTask| Hook
    Hook -->|optimistic update| UI
    Hook -->|async operations| Service
    Service --> SupabaseLib
    SupabaseLib <-->|REST / Realtime| Supabase
    Hook <-->|read/write cache & queue| LocalStorage
    Service -->|fallback read| LocalStorage
```

## Components and Interfaces

### `src/lib/supabase.ts`

Menginisialisasi dan mengekspor Supabase client. Membaca env variables dan mengembalikan `null` jika tidak tersedia (graceful degradation).

```typescript
import { createClient, SupabaseClient } from '@supabase/supabase-js';

export type Database = {
  public: {
    tables: {
      tasks: {
        Row: TaskRow;
        Insert: TaskRow;
        Update: Partial<TaskRow>;
      };
    };
  };
};

export interface TaskRow {
  id: string;
  title: string;
  description: string | null;
  column: string;
  created_at: number;
  position: number;
}

let _client: SupabaseClient<Database> | null = null;

export function getSupabaseClient(): SupabaseClient<Database> | null {
  if (_client) return _client;
  const url = import.meta.env.VITE_SUPABASE_URL;
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) {
    console.error('[Supabase] VITE_SUPABASE_URL atau VITE_SUPABASE_ANON_KEY tidak ditemukan. Sync dinonaktifkan.');
    return null;
  }
  _client = createClient<Database>(url, key);
  return _client;
}
```

### `src/lib/task-service.ts`

Service layer yang mengabstraksi semua operasi database. Komponen dan hook tidak perlu tahu tentang Supabase secara langsung.

```typescript
interface TaskService {
  fetchAll(): Promise<Task[]>;
  insert(task: Task): Promise<void>;
  remove(taskId: string): Promise<void>;
  updatePosition(taskId: string, column: ColumnId, position: number): Promise<void>;
  migrateFromLocalStorage(tasks: Task[]): Promise<void>;
}
```

### `src/hooks/use-board-sync.ts` (menggantikan `use-board.ts`)

Hook utama yang mengelola:
- State board lokal (sama seperti sebelumnya)
- Status koneksi (`online` / `offline` / `loading` / `error`)
- Offline queue untuk operasi yang belum tersinkronisasi
- Auto-sync saat koneksi kembali

```typescript
interface UseBoardSyncReturn {
  board: BoardState;
  status: 'loading' | 'online' | 'offline' | 'error';
  addTask(column: ColumnId, title: string, description?: string): void;
  deleteTask(column: ColumnId, taskId: string): void;
  moveTask(from: ColumnId, to: ColumnId, taskId: string, overIndex?: number): void;
}
```

### `src/components/layout/sync-status.tsx` (komponen baru)

Badge status koneksi di Navbar, menggantikan badge "Auto-saved" yang statis.

| Status | Tampilan |
|---|---|
| `loading` | Spinner + "Memuat..." |
| `online` | ✅ Hijau + "Tersimpan" |
| `offline` | 🔴 Merah + "Offline" |
| `error` | ⚠️ Kuning + "Error sync" |

## Data Models

### Tabel `tasks` di Supabase

```sql
CREATE TABLE tasks (
  id          TEXT        PRIMARY KEY,
  title       TEXT        NOT NULL,
  description TEXT,
  column      TEXT        NOT NULL CHECK (column IN ('todo', 'doing', 'done')),
  created_at  BIGINT      NOT NULL,
  position    INTEGER     NOT NULL DEFAULT 0
);

ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "allow_all_anon"
  ON tasks
  FOR ALL
  TO anon
  USING (true)
  WITH CHECK (true);
```

### Offline Queue

Disimpan di `localStorage` dengan key `kanban-offline-queue-v1`:

```typescript
interface OfflineOperation {
  id: string;           // UUID operasi
  type: 'insert' | 'delete' | 'update';
  payload: TaskRow;
  timestamp: number;
}
```

### Migration Flag

Key `kanban-migrated-v1` di `localStorage` dengan nilai `"true"` menandai bahwa migrasi awal sudah selesai.

## Error Handling

| Skenario | Penanganan |
|---|---|
| Env variables tidak ada | Log error ke console, jalankan tanpa sync (localStorage only) |
| Fetch awal gagal | Tampilkan error state, gunakan data localStorage sebagai fallback |
| Operasi tulis gagal | Rollback optimistic update, tambahkan ke offline queue, tampilkan toast error |
| Konflik saat sync offline | Last-write-wins: bandingkan `created_at` timestamp, nilai tertinggi menang |
| Migrasi gagal | Catat error ke console, lanjutkan dengan data localStorage, jangan set migration flag |

## Testing Strategy

Karena ini adalah integrasi frontend-to-cloud dengan UI state management, pengujian mencakup:

- **Unit tests** (Vitest + Testing Library): logika migrasi, offline queue, resolusi konflik, dan transisi status.
- **Integration tests**: operasi CRUD end-to-end menggunakan Supabase test project atau mock.
- **Property-based tests** (fast-check): untuk invariant data consistency yang dijelaskan di bawah.

## Correctness Properties

### Property 1: Migrasi Lengkap

Untuk setiap set task yang ada di localStorage sebelum migrasi, setelah proses migrasi berhasil, seluruh task tersebut harus ditemukan di Supabase dengan data yang identik (id, title, description, column, created_at).

**Validates: Requirements 3.1, 3.2**

### Property 2: Migration Flag Idempoten

Setelah migrasi berhasil dijalankan satu kali, menjalankan ulang proses inisialisasi tidak boleh mengupload task duplikat ke Supabase, berapa pun jumlah task yang ada di localStorage.

**Validates: Requirements 3.2, 3.3**

### Property 3: Konsistensi State Setelah Operasi

Untuk setiap operasi (addTask, deleteTask, moveTask) yang dijalankan saat online, state board lokal dan data di Supabase harus identik setelah operasi selesai — jumlah task per kolom sama, id task sama, urutan posisi sama.

**Validates: Requirements 4.1, 4.2, 4.3**

### Property 4: Konsistensi State Saat Offline

Untuk setiap urutan operasi yang dilakukan saat offline, state board lokal harus tetap konsisten: tidak ada task duplikat, task yang dihapus tidak muncul kembali, task yang dipindah berada di kolom yang benar.

**Validates: Requirements 6.1**

### Property 5: Sync Offline Round-Trip

Untuk setiap perubahan yang dilakukan saat offline dan disimpan di offline queue, setelah koneksi kembali dan sync selesai, seluruh perubahan tersebut harus tercermin di Supabase — tidak ada operasi yang hilang atau terduplikasi.

**Validates: Requirements 6.3**

### Property 6: Resolusi Konflik Last-Write-Wins

Untuk dua versi task dengan `created_at` yang berbeda yang berkonflik saat sync, versi dengan nilai `created_at` yang lebih tinggi selalu menang — properti ini harus berlaku untuk semua pasangan nilai timestamp yang valid.

**Validates: Requirements 6.5**
