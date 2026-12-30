# Requirements Document

## Introduction

Proyek Kanban Todolist saat ini menyimpan semua data task di `localStorage` browser. Fitur ini menggantikan penyimpanan lokal dengan **Supabase** sebagai database cloud, sehingga data tersimpan secara persisten di server, dapat diakses dari browser manapun, dan tetap tersedia saat offline melalui mekanisme sinkronisasi dua arah. Tidak ada sistem autentikasi — semua pengguna berbagi satu board yang sama.

## Glossary

| Istilah | Definisi |
|---|---|
| **Supabase** | Platform backend open-source berbasis PostgreSQL yang digunakan sebagai database cloud |
| **Task** | Sebuah item pekerjaan dengan `id`, `title`, `description` opsional, `createdAt`, dan `column` |
| **Board** | Kumpulan task yang diorganisir dalam tiga kolom: `todo`, `doing`, `done` |
| **Column** | Salah satu dari tiga status task: `todo`, `doing`, atau `done` |
| **localStorage** | Penyimpanan data di browser yang digunakan sebelum integrasi Supabase |
| **Migrasi** | Proses memindahkan data dari localStorage ke Supabase saat pertama kali terhubung |
| **Sinkronisasi** | Proses menyelaraskan data antara state lokal dan Supabase |
| **Offline** | Kondisi ketika browser tidak memiliki koneksi internet aktif |
| **Optimistic Update** | Teknik memperbarui UI secara langsung sebelum konfirmasi dari server |
| **Environment Variable** | Variabel konfigurasi yang disimpan di file `.env` dan tidak di-commit ke repositori |

## Requirements

### Requirement 1: Koneksi ke Supabase

**User Story:** Sebagai developer, saya ingin mengkonfigurasi koneksi Supabase melalui environment variables, sehingga kredensial tidak ter-expose di kode sumber.

#### Acceptance Criteria

1.1 THE system SHALL membaca `VITE_SUPABASE_URL` dan `VITE_SUPABASE_ANON_KEY` dari environment variables untuk menginisialisasi koneksi Supabase.

1.2 IF `VITE_SUPABASE_URL` atau `VITE_SUPABASE_ANON_KEY` tidak tersedia, THEN THE system SHALL menampilkan pesan error yang jelas di console dan menonaktifkan fitur sync tanpa menyebabkan crash.

1.3 THE system SHALL menyediakan file `.env.example` yang berisi nama environment variable yang dibutuhkan tanpa nilai aktual.

---

### Requirement 2: Skema Database

**User Story:** Sebagai developer, saya ingin tabel Supabase yang terstruktur dengan baik, sehingga data task dapat disimpan dan diquery secara efisien.

#### Acceptance Criteria

2.1 THE system SHALL menggunakan tabel bernama `tasks` di Supabase dengan kolom: `id` (text, primary key), `title` (text, not null), `description` (text, nullable), `column` (text, not null), `created_at` (bigint, not null), dan `position` (integer, not null).

2.2 THE system SHALL menyediakan SQL migration script yang dapat dijalankan di Supabase SQL editor untuk membuat tabel `tasks`.

2.3 THE system SHALL menggunakan Row Level Security (RLS) di Supabase dengan kebijakan yang mengizinkan operasi read, insert, update, dan delete untuk semua pengguna (anon role) karena tidak ada autentikasi.

---

### Requirement 3: Migrasi Data dari localStorage

**User Story:** Sebagai pengguna, saya ingin data task yang sudah ada di browser saya tetap tersimpan saat app terhubung ke Supabase, sehingga saya tidak kehilangan pekerjaan yang sudah dicatat.

#### Acceptance Criteria

3.1 WHEN app pertama kali terhubung ke Supabase dan tabel `tasks` kosong, THEN THE system SHALL mengupload semua task yang ada di localStorage ke Supabase secara otomatis.

3.2 WHEN migrasi selesai, THE system SHALL menandai localStorage dengan flag migrasi sehingga proses upload tidak terulang pada kunjungan berikutnya.

3.3 WHEN tabel `tasks` di Supabase sudah berisi data, THEN THE system SHALL menggunakan data dari Supabase dan mengabaikan data localStorage tanpa melakukan migrasi ulang.

3.4 IF terjadi error selama proses migrasi, THEN THE system SHALL tetap menggunakan data localStorage sebagai fallback dan mencatat error ke console.

---

### Requirement 4: Operasi CRUD Tersinkronisasi

**User Story:** Sebagai pengguna, saya ingin setiap perubahan task (tambah, hapus, pindah kolom) langsung tersimpan ke Supabase, sehingga data selalu up-to-date di cloud.

#### Acceptance Criteria

4.1 WHEN pengguna menambahkan task baru, THE system SHALL menyimpan task tersebut ke Supabase dan memperbarui UI secara optimistic tanpa menunggu konfirmasi server.

4.2 WHEN pengguna menghapus task, THE system SHALL menghapus task dari Supabase dan memperbarui UI secara optimistic.

4.3 WHEN pengguna memindahkan task ke kolom lain atau mengubah posisi dalam kolom (drag and drop), THE system SHALL memperbarui kolom dan posisi task di Supabase.

4.4 IF operasi tulis ke Supabase gagal, THEN THE system SHALL mengembalikan UI ke state sebelumnya (rollback) dan menampilkan notifikasi error kepada pengguna.

---

### Requirement 5: Loading State dan Feedback

**User Story:** Sebagai pengguna, saya ingin tahu kapan data sedang dimuat dari Supabase, sehingga saya tidak kebingungan melihat board yang kosong.

#### Acceptance Criteria

5.1 WHILE data task sedang diambil dari Supabase saat pertama kali app dibuka, THE system SHALL menampilkan indikator loading pada board.

5.2 WHEN data berhasil dimuat dari Supabase, THE system SHALL menghilangkan indikator loading dan menampilkan task.

5.3 IF koneksi ke Supabase gagal saat app dibuka, THEN THE system SHALL menampilkan pesan error dan menampilkan data dari localStorage sebagai fallback.

---

### Requirement 6: Dukungan Offline

**User Story:** Sebagai pengguna, saya ingin tetap bisa melihat dan mengedit task saat tidak ada internet, sehingga saya tidak terhenti dalam pekerjaan saya.

#### Acceptance Criteria

6.1 WHILE pengguna dalam kondisi offline, THE system SHALL tetap menampilkan data task dari localStorage dan mengizinkan operasi tambah, hapus, dan pindah task secara lokal.

6.2 WHILE pengguna dalam kondisi offline, THE system SHALL menampilkan indikator status "Offline" yang terlihat jelas di UI.

6.3 WHEN koneksi internet kembali tersedia, THE system SHALL secara otomatis mensinkronisasi perubahan yang dibuat saat offline ke Supabase.

6.4 WHEN sinkronisasi setelah offline berhasil, THE system SHALL menghilangkan indikator "Offline" dan menampilkan konfirmasi bahwa data telah tersinkronisasi.

6.5 IF terjadi konflik data antara perubahan offline dan data di Supabase, THEN THE system SHALL menggunakan strategi "last-write-wins" berdasarkan timestamp `createdAt`.
