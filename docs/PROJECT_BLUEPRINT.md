# Project Blueprint - ZaneApp

## 1. Ringkasan

ZaneApp adalah aplikasi mobile untuk membantu seseorang mengelola keuangan pribadi, kegiatan harian, ibadah, dan kebutuhan sehari-hari. AI dapat membantu memahami dan menyusun informasi, tetapi pengguna tetap memegang kendali atas tindakan yang mengubah data.

Target utama adalah Android dan iOS. Dukungan web bersifat sekunder dan hanya akan dipertahankan jika semua dependency dan pengalaman pengguna mendukungnya tanpa mengorbankan aplikasi mobile.

## 2. Visi dan prinsip produk

- Satu aplikasi personal untuk rutinitas penting, bukan jejaring sosial.
- Personal-first, multi-user-ready: setiap pengguna memiliki data terpisah.
- Pengguna memahami dan menyetujui setiap perubahan finansial atau planner yang diusulkan AI.
- Keuangan harus akurat, dapat ditelusuri, dan tidak berubah diam-diam.
- Ibadah dan pengingat menghormati lokasi, zona waktu, metode perhitungan, serta pilihan pengguna.
- UI dirancang khusus, bukan tampilan template generik.
- Biaya operasional rendah menjadi target; batas layanan gratis harus terlihat dan tidak boleh menjadi asumsi unlimited.
- Privasi dan pengumpulan data minimum menjadi persyaratan produk.

## 3. Pengguna dan batas scope

### Pengguna sasaran

Individu yang ingin mengatur uang, tugas/agenda, kebiasaan, dan jadwal ibadah dari satu aplikasi. Setiap akun hanya mengakses datanya sendiri.

### Bukan sasaran versi awal

- Akun bersama, keluarga, tim, atau berbagi data antarpengguna.
- Fitur sosial, feed, komunitas, atau pesan antar pengguna.
- Integrasi rekening bank, pembayaran, atau transaksi otomatis.
- Nasihat investasi, kredit, pajak, atau keputusan finansial profesional.
- AI yang mengeksekusi tindakan tanpa konfirmasi.

## 3a. Batas rilis MVP yang disetujui

MVP pertama berisi fondasi Expo, Google Sign-In dan pemisahan data pengguna di Supabase, dashboard sederhana, satu dompet dengan CRUD pemasukan/pengeluaran dan kategori, serta jadwal salat dengan lokasi manual dan metode perhitungan pilihan pengguna.

MVP tidak mencakup cuaca, banyak dompet/transfer, fitur keuangan lanjutan, Planner, AI, atau notifikasi salat. Fitur tersebut tetap menjadi arah produk pasca-MVP kecuali diputuskan lain. Rincian implementasi berada di `FEATURE_SPECIFICATION.md`.

## 4. Platform dan repository

- Aplikasi target: React Native + Expo + TypeScript.
- Target utama: Android dan iOS.
- Web: opsional; tidak boleh menghambat kualitas mobile.
- Repository saat ini memuat prototype React + Vite di root. Aplikasi Expo dibuat di folder `mobile/`.
- Jangan menghapus, menimpa, atau memigrasikan prototype sebagai efek samping setup Expo. Monorepo tidak digunakan kecuali ada keputusan baru.

## 5. Navigasi produk penuh dan MVP

Produk penuh direncanakan memiliki lima area navigasi:

1. **Home** - ringkasan uang, jadwal ibadah, agenda, dan quick actions.
2. **Finance** - dompet, kategori, transaksi, anggaran, tabungan, utang, laporan.
3. **Assistant** - percakapan dan usulan AI.
4. **Planner** - kalender, tugas, event, catatan, jurnal, tujuan, kebiasaan.
5. **Profile** - identitas akun, preferensi, keamanan, privasi, ekspor, dan penghapusan akun.

Prayer/Ibadah memiliki halaman khusus dan dapat dibuka dari Home maupun Planner. MVP hanya menampilkan Home, Finance, Prayer, dan Profile. Assistant dan Planner ditambahkan setelah fitur pasca-MVP siap.

## 6. Modul produk

### Dashboard

Ringkasan saldo dan arus kas, grafik, transaksi terbaru, anggaran yang mendekati batas, salat berikutnya, agenda hari ini, ringkasan AI, dan quick actions. Dashboard hanya menampilkan data yang dapat dimuat; setiap ringkasan harus memiliki state loading/error/empty.

### Finance

Wallet, categories, transactions, budgets, savings goals, debts, recurring transactions, reports, analytics. Mendukung IDR pada versi pertama. Transfer antardompet tidak dihitung sebagai income atau expense. Saldo harus konsisten setelah create, edit, delete, atau transfer.

### AI Assistant

Asisten bahasa alami untuk transaksi, pertanyaan finansial berbasis data pengguna, pencarian transaksi, ringkasan, kalkulasi, rekomendasi anggaran, dan bantuan planner. AI memberikan jawaban/usulan terstruktur; mutasi data memerlukan preview dan persetujuan eksplisit.

### Prayer / Ibadah

Perhitungan waktu salat di perangkat menggunakan Adhan.js. Mendukung lokasi manual/otomatis, metode perhitungan, penyesuaian waktu, kalender Hijriah, countdown, dan pengingat. Jadwal dan notifikasi harus mengikuti zona waktu serta izin perangkat.

### Planner

Calendar, daily agenda, task, priority, deadline, reminder, notes, journal, goals, habit tracking. AI dapat menyusun rancangan task/event namun tidak menyimpannya sebelum pengguna mengonfirmasi.

### Profile dan Settings

Profil, Google account, theme, currency, timezone, notifications, location, AI settings/usage, privacy, data export/backup, logout, dan account deletion.

## 7. Arsitektur tingkat tinggi

```text
Expo mobile client
  - UI, navigation, local presentation state
  - Supabase Auth session
  - TanStack Query for server state
  - Supabase client with public/publishable key + user session
           |
           +--> Supabase Auth
           +--> PostgreSQL with RLS
           +--> Supabase Edge Functions
                    |
                    +--> OpenRouter API (server-side secret only)

Device capabilities
  - location permission
  - permission-aware local notifications and scheduled remote push
  - prayer-time calculation
```

Client-provided identity is never sufficient authorization. Database policies and Edge Functions must validate the authenticated user and ownership server-side.

## 8. Data ownership

- Setiap data privat dimiliki satu `auth.users.id`.
- Tidak ada akses lintas pengguna di versi awal.
- User-facing tables include `user_id` and RLS.
- Public/static reference data, if introduced, must be explicitly separated from private data.
- Account deletion must define behavior for owned rows, AI history, and any external provider data before release.

## 9. Product quality attributes

- **Correctness:** financial calculations are deterministic and tested.
- **Privacy:** collect only data needed by a feature.
- **Resilience:** handle offline/network/rate-limit states without corrupting local input.
- **Accessibility:** readable contrast, scalable text, labels, touch targets, and screen-reader semantics.
- **Maintainability:** feature-oriented modules, strict types, migrations, tests, and reviewed dependencies.
- **Transparency:** show AI limitations and free-tier/notification limitations where relevant.

## 10. Success criteria

The MVP can authenticate a user, load only their own records, record and correct single-wallet income/expense transactions, display a dashboard, and calculate prayer times for a manually configured location. Planner and AI are post-MVP; AI is released only after secure server-side invocation, quota handling, privacy review, and explicit confirmation flows pass.

## 11. Source of truth

`plan/PLAN.MD` contains the original user-approved product direction. This document and the feature specs operationalize it. If they conflict, stop and ask for a decision; do not silently reinterpret the scope. Open questions are tracked in `OPEN_DECISIONS.md`.
