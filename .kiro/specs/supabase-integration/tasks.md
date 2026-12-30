# Implementation Plan

## Overview

Implementasi integrasi Supabase dilakukan dalam delapan gelombang. Dimulai dari setup client dan skema database, diikuti service layer, hook utama dengan logika sync, offline support, pembaruan UI, dan diakhiri dengan property-based tests. Setiap gelombang bergantung pada gelombang sebelumnya.

## Tasks

- [x] 1. Setup Supabase client dan environment
  - [x] 1.1 Buat file `.env.example` dengan variabel `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY`
    _Requirements: 1.3_
  - [x] 1.2 Buat `src/lib/supabase.ts` dengan fungsi `getSupabaseClient()` yang membaca env variables dan mengembalikan `null` jika tidak tersedia, disertai log error yang jelas
    _Requirements: 1.1, 1.2_
  - [x] 1.3 Buat SQL migration script `supabase/migrations/001_create_tasks.sql` dengan DDL tabel `tasks`, kolom `CHECK`, enable RLS, dan policy `allow_all_anon`
    _Requirements: 2.1, 2.2, 2.3_

- [x] 2. Buat task-service layer
  - [x] 2.1 Buat `src/lib/task-service.ts` dengan fungsi `fetchAll()` yang mengambil semua task dari Supabase, diurutkan berdasarkan `column` dan `position`
    _Requirements: 4.1, 5.1_
  - [x] 2.2 Tambahkan fungsi `insert(task)` ke task-service yang menyimpan satu task baru ke Supabase
    _Requirements: 4.1_
  - [x] 2.3 Tambahkan fungsi `remove(taskId)` ke task-service yang menghapus task dari Supabase berdasarkan id
    _Requirements: 4.2_
  - [x] 2.4 Tambahkan fungsi `updatePosition(taskId, column, position)` ke task-service yang memperbarui kolom dan posisi task
    _Requirements: 4.3_
  - [x] 2.5 Tambahkan fungsi `migrateFromLocalStorage(tasks)` ke task-service yang melakukan batch insert task dari localStorage ke Supabase menggunakan `upsert`
    _Requirements: 3.1_

- [x] 3. Buat hook useBoardSync dengan logika inti
  - [x] 3.1 Buat `src/hooks/use-board-sync.ts` dengan state `board`, `status` (`loading | online | offline | error`), dan offline queue; inisialisasi dengan fetch dari Supabase saat mount
    _Requirements: 5.1, 5.2, 5.3_
  - [x] 3.2 Implementasi logika migrasi di `useBoardSync`: cek migration flag di localStorage, jika tabel kosong jalankan migrasi, set flag setelah berhasil
    _Requirements: 3.1, 3.2, 3.3, 3.4_
  - [x] 3.3 Implementasi `addTask` dengan optimistic update: perbarui state lokal dan localStorage langsung, lalu kirim ke Supabase; rollback dan tampilkan toast jika gagal
    _Requirements: 4.1, 4.4_
  - [x] 3.4 Implementasi `deleteTask` dengan optimistic update dan rollback yang sama
    _Requirements: 4.2, 4.4_
  - [x] 3.5 Implementasi `moveTask` dengan optimistic update, hitung ulang `position` untuk seluruh kolom yang terpengaruh, dan kirim update ke Supabase
    _Requirements: 4.3, 4.4_

- [x] 4. Implementasi offline support
  - [x] 4.1 Tambahkan listener `window.addEventListener('online' | 'offline')` di `useBoardSync` untuk mendeteksi perubahan status koneksi dan memperbarui state `status`
    _Requirements: 6.1, 6.2_
  - [x] 4.2 Saat operasi tulis gagal karena offline, simpan operasi ke offline queue di localStorage (key `kanban-offline-queue-v1`) alih-alih menampilkan error
    _Requirements: 6.1_
  - [x] 4.3 Implementasi fungsi `flushOfflineQueue()` yang memproses antrian operasi secara berurutan saat koneksi kembali, dengan strategi last-write-wins berdasarkan `created_at` untuk konflik
    _Requirements: 6.3, 6.5_
  - [x] 4.4 Tampilkan toast konfirmasi "Data berhasil disinkronisasi" setelah `flushOfflineQueue()` selesai tanpa error
    _Requirements: 6.4_

- [x] 5. Update UI untuk menampilkan status sinkronisasi
  - [x] 5.1 Buat komponen `src/components/layout/sync-status.tsx` yang menerima prop `status` dan merender badge dengan ikon dan teks sesuai state (`loading`, `online`, `offline`, `error`)
    _Requirements: 5.1, 5.2, 6.2, 6.4_
  - [x] 5.2 Update `src/components/layout/navbar.tsx` untuk menggunakan `SyncStatus` sebagai pengganti badge "Auto-saved" yang statis
    _Requirements: 5.1, 6.2_
  - [x] 5.3 Update `src/components/kanban/board.tsx` untuk menggunakan hook `useBoardSync` sebagai pengganti `useBoard`, dan tampilkan loading state di board saat `status === 'loading'`
    _Requirements: 5.1, 5.2_
  - [x] 5.4 Pastikan `KanbanBoard` meneruskan `status` ke `Navbar` melalui context atau prop drilling yang sesuai dengan arsitektur yang ada
    _Requirements: 5.1, 6.2_

- [x] 6. Tulis property-based tests
  - [x] 6.1 Tulis property test untuk migrasi lengkap (Property 1): generate array task sembarang, jalankan migrasi, verifikasi semua task ada di output dengan data identik
    _Requirements: 3.1, 3.2_
  - [x] 6.2 Tulis property test untuk idempoten migration flag (Property 2): jalankan inisialisasi dua kali, verifikasi tidak ada duplikat di Supabase
    _Requirements: 3.2, 3.3_
  - [x] 6.3 Tulis property test untuk konsistensi state online (Property 3): generate urutan operasi acak, verifikasi state lokal dan Supabase identik setelah setiap operasi
    _Requirements: 4.1, 4.2, 4.3_
  - [x] 6.4 Tulis property test untuk konsistensi state offline (Property 4): generate urutan operasi offline acak, verifikasi tidak ada duplikat atau inkonsistensi di state lokal
    _Requirements: 6.1_
  - [x] 6.5 Tulis property test untuk sync round-trip offline (Property 5): generate operasi offline, flush queue, verifikasi semua operasi tercermin di Supabase
    _Requirements: 6.3_
  - [x] 6.6 Tulis property test untuk last-write-wins (Property 6): generate dua versi task dengan timestamp berbeda, verifikasi resolusi konflik selalu memilih timestamp tertinggi
    _Requirements: 6.5_

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2", "1.3"] },
    { "id": 1, "tasks": ["2.1", "2.2", "2.3", "2.4", "2.5"] },
    { "id": 2, "tasks": ["3.1"] },
    { "id": 3, "tasks": ["3.2", "3.3", "3.4", "3.5"] },
    { "id": 4, "tasks": ["4.1", "4.2"] },
    { "id": 5, "tasks": ["4.3", "4.4"] },
    { "id": 6, "tasks": ["5.1", "5.2", "5.3", "5.4"] },
    { "id": 7, "tasks": ["6.1", "6.2", "6.3", "6.4", "6.5", "6.6"] }
  ]
}
```

## Notes

- Jalankan SQL migration script di Supabase SQL Editor sebelum menjalankan app untuk pertama kali.
- Pastikan file `.env` sudah dibuat dari `.env.example` dan diisi dengan URL dan anon key dari dashboard Supabase.
- File `.env` tidak boleh di-commit ke repositori (sudah ada di `.gitignore`).
- Library property-based testing yang direkomendasikan: **fast-check** (`npm install --save-dev fast-check`).
- Supabase `@supabase/supabase-js` sudah ada di dependencies, tidak perlu install ulang.
