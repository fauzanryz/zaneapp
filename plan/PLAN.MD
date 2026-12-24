Siap bang, paham! Berarti kita ubah pendekatannya. Kita tidak perlu membahas tutorial download, instalasi aplikasi, atau menjalankan perintah satu per satu.

Kita akan menggunakan metode **Vibe Coding dengan AI Coding Agent**, misalnya OpenCode Desktop. Tugas saya menyiapkan blueprint, arsitektur, spesifikasi fitur, database, aturan coding, dan tahapan pengerjaan. Coding agent yang mengimplementasikan project berdasarkan rencana tersebut.

Jadi targetnya bukan sekadar membuat aplikasi cepat, tetapi membangun aplikasi yang terstruktur, konsisten, dan bisa dikembangkan dalam jangka panjang.

# **Master Plan — ZaneApp**

# **ZaneApp**

Project Blueprint

[Dashpay Mobile App by Mietimi Cynthia Bila on Dribbble](https://images.openai.com/static-rsc-4/973hhgoSPxxfGyq9zsIgcsXLLxYiMNCXTo9VI0Xg-tIkUE8GRX7B-mCWUi3rr0w2F4AfiuDr0cev43BX36uzpJ_C_h1x4N4J9ZG2LHTWCFOpII1cOFyDCEDBGfT9i6PyDLEnyb9jQEBTwg24td4cmZH9z5kxFGl_ldNrg18HHWo?purpose=inline)

[dribbble.com](https://dribbble.com/shots/26933841-Dashpay-Mobile-App?utm_source=chatgpt.com)

**Visi aplikasi**

Satu aplikasi untuk mengelola keuangan pribadi, aktivitas harian, ibadah, dan kebutuhan sehari-hari dengan bantuan AI.

**Android + iOS**

Cross-platform

**AI Assistant**

Gemini API

**Supabase**

Cloud database

**Custom UI**

React Native Reusables

## **1. Keputusan teknologi yang dikunci**

| Kategori           | Teknologi              |
| ------------------ | ---------------------- |
| Framework          | React Native           |
| Framework runtime  | Expo                   |
| Bahasa             | TypeScript             |
| UI component       | React Native Reusables |
| Styling            | NativeWind             |
| Navigation         | Expo Router            |
| Backend            | Supabase               |
| Database           | PostgreSQL             |
| Authentication     | Supabase Auth + Google |
| AI                 | Gemini API             |
| State              | Zustand                |
| Server state       | TanStack Query         |
| Form               | React Hook Form + Zod  |
| Chart              | Victory Native         |
| Prayer calculation | Adhan.js               |
| Notifications      | Expo Notifications     |
| Icons              | Lucide React Native    |

Keputusan tambahan:

- Mendukung Android, iOS, dan web jika memungkinkan.
- Light Mode dan Dark Mode.
- Google Sign-In sebagai metode login utama.
- Tidak menggunakan Laravel.
- Tidak menggunakan MySQL.
- Tidak menggunakan SQLite.
- Tidak menggunakan local AI.
- Tidak menggunakan VPS atau hosting yang harus dikelola sendiri.
- Mengutamakan layanan gratis.

React Native Reusables menjadi basis komponen, tetapi desain visualnya kita buat sendiri. Kita tidak ingin aplikasi terlihat seperti template generik.

# **2. Struktur navigasi dan pengalaman pengguna**

Kita menggunakan lima navigasi utama.

Home

Finance

Assistant

Planner

Profile

**Aturan navigasi**

- Home: ringkasan seluruh informasi.
- Finance: seluruh pengelolaan keuangan.
- Assistant: pusat interaksi AI.
- Planner: aktivitas dan agenda.
- Profile: akun, preferensi, pengaturan.

Ibadah akan memiliki halaman khusus yang dapat diakses dari Dashboard dan Planner.

## **3. Detail seluruh modul**

### **Modul A — Dashboard**

[Novbank - Mobile Fintech Banking Overview Dashboard by Delibix on Dribbble](https://images.openai.com/static-rsc-4/J3IklEvk8M762rjiG1vUG5RXDMJyx3ql3SDScQ73UXLJq_AF6AlEP93Grk2KAOuzCu63Rj6MMQjR5RXkJvfLFOoTrsgR782uUhmz9oNRSagOGHbPjo8VU4t-3NE4YYP1OqbANwwr_2Ws-bFCi3mdn_zBwWwzDj07Tknw6HZ9V8s?purpose=inline)

[dribbble.com](https://dribbble.com/shots/26747562-Novbank-Mobile-Fintech-Banking-Overview-Dashboard?utm_source=chatgpt.com)

Dashboard menjadi pusat informasi aplikasi.

Fitur:

- Greeting berdasarkan waktu.
- Ringkasan saldo seluruh dompet.
- Pemasukan dan pengeluaran bulan ini.
- Grafik pengeluaran.
- Transaksi terakhir.
- Anggaran yang hampir habis.
- Jadwal salat berikutnya.
- Agenda hari ini.
- Ringkasan AI.
- Quick Actions untuk transaksi, tugas, dan catatan.

### **Modul B — Finance**

[💳 Smart Finance & Budget Management App by Ridoy Ahmed for Arobix Design on Dribbble](https://images.openai.com/static-rsc-4/4A_DE9oiqJKhMJMn_PYupTLEYbvphkMnpn7IQgzpB1JCChGNIPtrxVa0xxpMoQLie-pGjM-R1FAjTBJ5g9hT08fyqpqoyFsDAezVsHN8FYE6SFaJ_Cnzc2tgxeLeHWSPo12f1EdbJLWhkpk52tJ9NsoRUPSAFHF9HZCqvc0ILiA?purpose=inline)

[dribbble.com](https://dribbble.com/shots/26735440--Smart-Finance-Budget-Management-App?utm_source=chatgpt.com)

Fitur keuangan dibagi menjadi:

| Submodul     | Fitur                              |
| ------------ | ---------------------------------- |
| Wallet       | Banyak dompet, rekening, dan saldo |
| Transactions | Pemasukan, pengeluaran, transfer   |
| Categories   | Kategori dan subkategori           |
| Budgets      | Anggaran per kategori              |
| Savings      | Target tabungan                    |
| Debts        | Utang dan piutang                  |
| Recurring    | Transaksi rutin                    |
| Reports      | Laporan keuangan                   |
| Analytics    | Analisis pola pengeluaran          |

Ketentuan bisnis:

- Transfer antardompet bukan pemasukan atau pengeluaran.
- Transaksi yang diedit harus memperbarui perhitungan saldo.
- Transaksi yang dihapus tidak boleh meninggalkan saldo yang salah.
- Nominal menggunakan tipe numeric.
- Mendukung mata uang IDR terlebih dahulu.
- Mendukung tanggal transaksi dan waktu pencatatan.

### **Modul C — AI Assistant**

[FINORA AI Personal Finance Mobile App UI Design by Innovative Glance on Dribbble](https://images.openai.com/static-rsc-4/yQpUclKTQUSordd_kZ3sjOOfg1L0mrQrnrJM9uxCE4PkD3yuCgpbp7pzSXCVYWt26WPtzq3Ud23CBSee1gHqXda0F-N9Nic4okXP-oBSD5zJO4SHtDDGyL07dlD8m5nhdD7bti_BTLlyBScH7xpWoIkeFSRlj4rNyos4Fo_SUR8?purpose=inline)

[dribbble.com](https://dribbble.com/shots/27770268-FINORA-AI-Personal-Finance-Mobile-App-UI-Design?utm_source=chatgpt.com)

Ini salah satu fitur utama aplikasi.

Fitur AI:

1. Natural language transaction input.
2. Financial assistant.
3. Spending analysis.
4. Budget recommendation.
5. Transaction search.
6. Financial report explanation.
7. Daily and monthly summaries.
8. Calculation assistant.
9. Planner assistant.

Contoh percakapan:

> Saya baru saja membeli kopi 18 ribu dan makan siang 25 ribu menggunakan uang tunai.

AI menghasilkan usulan:

**Konfirmasi transaksi**

Kopi

**Rp18.000**

Makan siang

**Rp25.000**

**Total**

# **Rp43.000**

Dompet: Tunai · Jenis: Pengeluaran

Menunggu konfirmasi

AI tidak boleh langsung menyimpan transaksi tanpa persetujuan pengguna.

Kita juga akan membuat sistem pembatasan penggunaan AI agar tidak menghabiskan kuota gratis.

### **Modul D — Prayer / Ibadah**

[Prayer Times UI by Ahmad Nathan Firdaus on Dribbble](https://images.openai.com/static-rsc-4/1bijvDV1SQ0j-WPIChnujEUc2zlOjYgN2mJvKrm0BrCdxrsgVpB38yHLfSDqRh4xuujayxK7kfR8Gi_8DQExvXUz5Ng9WXG-O7HlN-mjzlSYzakncO3wkKEd51oq7QFyHMrXhERDQKQlW1ecqY19f7sQmCOCyuY1JoHds58nLFc?purpose=inline)

[dribbble.com](https://dribbble.com/shots/16109312-Prayer-Times-UI?utm_source=chatgpt.com)

Fitur:

- Subuh.
- Zuhur.
- Asar.
- Magrib.
- Isya.
- Countdown salat berikutnya.
- Lokasi otomatis atau manual.
- Metode perhitungan.
- Penyesuaian waktu.
- Kalender Hijriah.
- Notifikasi pengingat.
- Riwayat pengaturan lokasi.

Jadwal salat dihitung di perangkat menggunakan Adhan.js. Tidak perlu membuat layanan backend khusus untuk menghitung jadwal.

### **Modul E — Planner**

[Smart Planner UI – Your Schedule, Upgraded by AI by Sunmait - UX UI Team on Dribbble](https://images.openai.com/static-rsc-4/24e_A51X97osbJTl1CIfXndE_pefBy3ohuKrbcWIaR4ICWgROAZ2lrM46V5b9-GJITJdX73ObytW-XHAWMNgcvsbY2_ckebuNScCQ4qlQ7EecCiE9u3db9opUvKvreSpS8cyQiy8Wkcicl5f952LK0Nscof_4Zy8k76SiVVJCDs?purpose=inline)

[dribbble.com](https://dribbble.com/shots/25831476-Smart-Planner-UI-Your-Schedule-Upgraded-by-AI?utm_source=chatgpt.com)

Fitur:

- Calendar.
- Daily agenda.
- Task management.
- Task priority.
- Deadline.
- Reminder.
- Notes.
- Daily journal.
- Goals.
- Habit tracking.

Planner juga bisa terhubung dengan AI.

Contoh:

> Buatkan tugas untuk besok mengurus pembayaran listrik jam 9 pagi.

AI menyusun tugas, kemudian meminta konfirmasi sebelum menyimpan.

### **Modul F — Profile dan Settings**

Fitur:

- Profil pengguna.
- Google account.
- Pengaturan tema.
- Pengaturan mata uang.
- Pengaturan zona waktu.
- Pengaturan notifikasi.
- Pengaturan lokasi.
- Pengaturan AI.
- Data export.
- Data backup.
- Privacy settings.
- Logout dan account deletion.

# **4. Arsitektur database lengkap**

Kita akan mengembangkan database secara bertahap dengan migration SQL.

Semua tabel pribadi menggunakan `user_id` dan kebijakan RLS.

| Kelompok           | Tabel                        |
| ------------------ | ---------------------------- |
| User               | `app_profiles`               |
| Settings           | `app_settings`               |
| Devices            | `app_devices`                |
| Wallet             | `app_wallets`                |
| Categories         | `app_categories`             |
| Transactions       | `app_transactions`           |
| Budgets            | `app_budgets`                |
| Savings            | `app_savings_goals`          |
| Debt               | `app_debts`                  |
| Recurring          | `app_recurring_transactions` |
| AI Conversations   | `app_ai_conversations`       |
| AI Messages        | `app_ai_messages`            |
| AI Usage           | `app_ai_usage`               |
| Tasks              | `app_tasks`                  |
| Events             | `app_events`                 |
| Reminders          | `app_reminders`              |
| Journals           | `app_journals`               |
| Goals              | `app_goals`                  |
| Habits             | `app_habits`                 |
| Habit Logs         | `app_habit_logs`             |
| Prayer Settings    | `app_prayer_settings`        |
| Prayer Adjustments | `app_prayer_adjustments`     |

Kita juga harus menentukan hubungan tabel, foreign key, unique constraints, index, enum/status, serta aturan penghapusan data sebelum migration dibuat.

**Prinsip database:** jangan membuat tabel hanya karena sebuah halaman membutuhkan data. Desain berdasarkan hubungan dan aturan bisnis agar tidak terjadi duplikasi.

# **5. Arsitektur folder dan coding standards**

Struktur yang akan kita gunakan:

```
zaneapp/
│
├── app/
│   ├── (auth)/
│   ├── (tabs)/
│   ├── finance/
│   ├── prayer/
│   ├── planner/
│   └── settings/
│
├── components/
│   ├── ui/
│   ├── shared/
│   └── layout/
│
├── features/
│   ├── auth/
│   ├── dashboard/
│   ├── finance/
│   ├── assistant/
│   ├── prayer/
│   ├── planner/
│   └── settings/
│
├── hooks/
├── stores/
├── lib/
├── services/
├── types/
├── constants/
├── utils/
├── assets/
│
├── supabase/
│   ├── migrations/
│   └── functions/
│
├── docs/
│
└── package.json
```

Standar yang harus dipatuhi coding agent:

1. TypeScript strict mode.
2. Hindari `any` kecuali benar-benar diperlukan.
3. Pisahkan UI dan business logic.
4. Jangan membuat komponen raksasa.
5. Reusable component untuk elemen yang digunakan berulang.
6. Gunakan TanStack Query untuk data server.
7. Gunakan Zustand untuk state aplikasi.
8. Gunakan Zod untuk validasi.
9. Setiap fitur memiliki loading, empty, error, dan success state.
10. Jangan menaruh API key rahasia di client.
11. Jangan menggunakan Supabase Service Role Key di aplikasi.
12. Semua database changes melalui migration.
13. Semua tabel privat wajib memiliki kebijakan RLS yang diuji.
14. Jangan menghapus atau mengganti dependency tanpa alasan dan pemeriksaan kompatibilitas.

# **6. Roadmap pengerjaan Vibe Coding**

Ini urutan kerja utama. Setiap fase memiliki hasil yang harus selesai sebelum lanjut.

1. **Phase 0 — Project Foundation**

   Hasil:
   - Struktur project.
   - Konfigurasi Expo.
   - React Native Reusables.
   - NativeWind.
   - Expo Router.
   - Design tokens.
   - Light/Dark Theme.
   - Coding conventions.
2. **Phase 1 — Backend Foundation**

   Hasil:
   - Supabase project configuration.
   - Database architecture.
   - Migration system.
   - RLS policies.
   - Supabase client.
   - Error handling.
   - Environment configuration.
3. **Phase 2 — Authentication**

   Hasil:
   - Google OAuth.
   - Session management.
   - Login/logout.
   - User profile.
   - Protected routes.
   - Account deletion.
4. **Phase 3 — Design System & App Shell**

   Hasil:
   - Main navigation.
   - Dashboard layout.
   - Reusable components.
   - Typography.
   - Icons.
   - Modal, dialog, sheet.
   - Responsive layouts.
5. **Phase 4 — Finance Core**

   Hasil:
   - Wallet management.
   - Category management.
   - Transaction CRUD.
   - Transfer.
   - Balance calculation.
   - Transaction history.
6. **Phase 5 — Finance Advanced**

   Hasil:
   - Budgets.
   - Savings goals.
   - Debts.
   - Recurring transactions.
   - Reports.
   - Charts.
7. **Phase 6 — AI Assistant**

   Hasil:
   - Gemini integration.
   - Edge Functions.
   - Chat interface.
   - Structured output.
   - Transaction proposal.
   - Financial analysis.
   - AI usage limits.
8. **Phase 7 — Prayer Module**

   Hasil:
   - Location management.
   - Prayer time calculation.
   - Countdown.
   - Settings.
   - Notifications.
9. **Phase 8 — Planner Module**

   Hasil:
   - Calendar.
   - Tasks.
   - Events.
   - Reminders.
   - Journal.
   - Goals.
   - Habits.
10. **Phase 9 — Integration**

    Hasil:
    - Dashboard integration.
    - AI dengan Finance.
    - AI dengan Planner.
    - Prayer dengan Planner.
    - Notification center.
11. **Phase 10 — Quality Assurance**

    Hasil:
    - Unit testing.
    - Integration testing.
    - RLS security testing.
    - Android testing.
    - iOS testing.
    - Web testing.
    - Performance optimization.
    - Production build.

# **7. Aturan penggunaan AI Coding Agent**

Ini penting, bang. Kita jangan memberikan satu prompt besar seperti "buatkan semua aplikasi". Itu berisiko menghasilkan banyak file yang tidak konsisten.

Saya menyarankan pola kerja berikut:

**Workflow Vibe Coding**

1. Berikan blueprint dan aturan project kepada OpenCode.
2. Agent membaca struktur dan dokumentasi sebelum mengubah file.
3. Agent mengerjakan satu fase atau satu fitur.
4. Agent menjalankan pemeriksaan TypeScript, lint, dan test yang relevan.
5. Agent melaporkan file yang dibuat, diubah, dan hasil pemeriksaan.
6. Kita review hasilnya sebelum masuk ke pekerjaan berikutnya.

Kita akan membuat beberapa dokumen instruksi di dalam project:

| File                            | Isi                            |
| ------------------------------- | ------------------------------ |
| `AGENTS.md`                     | Aturan utama coding agent      |
| `docs/PROJECT_BLUEPRINT.md`     | Visi dan arsitektur aplikasi   |
| `docs/TECH_STACK.md`            | Teknologi dan dependency       |
| `docs/DATABASE_SCHEMA.md`       | Struktur database              |
| `docs/FEATURE_SPECIFICATION.md` | Spesifikasi seluruh fitur      |
| `docs/DESIGN_SYSTEM.md`         | Warna, komponen, dan aturan UI |
| `docs/SECURITY.md`              | Auth, RLS, secret management   |
| `docs/ROADMAP.md`               | Tahapan pengerjaan             |
| `docs/CHANGELOG.md`             | Riwayat perubahan              |

Dengan dokumen ini, ketika kita membuka sesi coding baru, agent dapat membaca konteks project tanpa harus mengulang seluruh pembahasan.

# **8. Strategi biaya Rp0**

Target kita tetap tidak mengeluarkan biaya operasional.

| Kebutuhan         | Pilihan                               |
| ----------------- | ------------------------------------- |
| Mobile framework  | Gratis                                |
| UI library        | Gratis                                |
| Database cloud    | Supabase Free                         |
| Authentication    | Supabase Free                         |
| Backend functions | Supabase Free quota                   |
| AI                | Gemini Free Tier                      |
| Source control    | GitHub Free                           |
| Coding agent      | Menggunakan akses/model yang tersedia |
| Push notification | Expo Notifications                    |
| Hosting sendiri   | Tidak ada                             |

Ada beberapa batasan yang harus diterima:

- Supabase Free memiliki kuota database, storage, bandwidth, dan Edge Functions.
- Project gratis dapat mengalami pause ketika tidak aktif sesuai ketentuan layanan.
- Gemini Free memiliki rate limit dan kebijakan penggunaan tersendiri.
- Push notification dan background execution berbeda perilakunya di Android dan iOS.
- Distribusi melalui App Store dan beberapa layanan build bisa memiliki biaya tersendiri.

Kita akan menghindari fitur berbayar sebagai dependency wajib. Kalau kuota gratis tidak cukup, aplikasi harus tetap menangani kondisi tersebut dengan baik.

# **9. Definition of Done**

Setiap fase tidak boleh dianggap selesai hanya karena agent berhasil membuat file.

Contoh kriteria:

| Fase       | Kriteria selesai                               |
| ---------- | ---------------------------------------------- |
| Foundation | Aplikasi berjalan, navigasi dan tema berfungsi |
| Auth       | Login Google dan session teruji                |
| Database   | Migration sukses dan RLS teruji                |
| Finance    | CRUD, transfer, dan saldo konsisten            |
| AI         | Output tervalidasi dan butuh konfirmasi        |
| Prayer     | Jadwal sesuai lokasi dan metode                |
| Planner    | CRUD, kalender, dan reminder berfungsi         |
| QA         | Tidak ada error kritis dan build berhasil      |

# **10. Strategi eksekusi yang saya rekomendasikan**

Saya ingin kita memulai dengan membuat **Project Documentation Pack** terlebih dahulu.

Bukan langsung coding seluruh aplikasi.

**Dokumen yang perlu disiapkan**

Prioritas pertama

AGENTS.md — instruksi utama OpenCode

PROJECT_BLUEPRINT.md — arsitektur keseluruhan

TECH_STACK.md — teknologi dan dependency

DATABASE_SCHEMA.md — tabel, relasi, dan aturan database

FEATURE_SPECIFICATION.md — spesifikasi seluruh modul

DESIGN_SYSTEM.md — identitas visual dan UI

SECURITY.md — autentikasi, RLS, dan API security

ROADMAP.md — tahapan implementasi

**Hasil akhirnya:** satu paket dokumentasi yang menjadi pedoman utama coding agent selama pengembangan.

**Satu keputusan tambahan sebelum blueprint dikunci:** aplikasi ini awalnya kita desain untuk penggunaan pribadi satu akun, tetapi struktur database dan autentikasinya tetap mendukung banyak pengguna.

Menurut saya, pendekatan terbaik adalah **multi-user ready, tetapi personal-first**. Artinya, setiap orang punya akun dan datanya sendiri, tanpa membuat sistem sosial atau fitur komunitas yang belum diperlukan.

Setelah fondasi dokumentasi ini selesai, kita bisa memberikan pekerjaan kepada OpenCode secara bertahap dengan spesifikasi yang jelas.