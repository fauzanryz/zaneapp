# Project Documentation Pack

Dokumen ini menjadi pedoman untuk pengembangan **ZaneApp**, aplikasi personal-first yang direncanakan untuk Android dan iOS menggunakan React Native + Expo.

## Status repository

Repository saat ini berisi prototipe web **ZaneApp** menggunakan React + Vite di root. Aplikasi native Expo dibuat di folder `mobile/`. Jangan menghapus atau mengganti prototipe web ketika melakukan scaffold.

## Urutan membaca

1. [`PROJECT_BLUEPRINT.md`](./PROJECT_BLUEPRINT.md) - visi, pengguna, arsitektur, dan batas produk.
2. [`OPEN_DECISIONS.md`](./OPEN_DECISIONS.md) - keputusan yang masih perlu persetujuan.
3. [`TECH_STACK.md`](./TECH_STACK.md) - teknologi dan aturan kompatibilitas.
4. [`FEATURE_SPECIFICATION.md`](./FEATURE_SPECIFICATION.md) - perilaku fitur dan acceptance criteria.
5. [`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md) - rancangan konseptual data; belum menjadi skema migration final.
6. [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) - prinsip visual dan aksesibilitas.
7. [`SECURITY.md`](./SECURITY.md) - autentikasi, RLS, secret, AI, privasi, dan pengujian.
8. [`ROADMAP.md`](./ROADMAP.md) - urutan delivery dan kriteria selesai.
9. [`CHANGELOG.md`](./CHANGELOG.md) - riwayat perubahan dokumen/keputusan.

Aturan coding agent ada di [`../AGENTS.md`](../AGENTS.md). Rencana induk dari pemilik project ada di [`../plan/PLAN.MD`](../plan/PLAN.MD).

## Status keputusan

- Dokumen ini menerjemahkan rencana induk menjadi panduan kerja, bukan persetujuan untuk langsung membuat seluruh aplikasi.
- Batas MVP, Google Sign-In sebagai metode login MVP, dan pengecualian cuaca sudah disetujui; rincian ada di `OPEN_DECISIONS.md` dan `FEATURE_SPECIFICATION.md`.
- Strategi repository juga sudah disetujui: pertahankan prototype root dan buat Expo di `mobile/`.
- Detail desain tabel dan aturan bisnis yang berpengaruh pada saldo harus direview sebelum migration pertama.
- Cuaca Open-Meteo ada di prototype web, tetapi belum menjadi fitur yang disetujui pada rencana induk mobile.
- Rincian keputusan lainnya ada di `OPEN_DECISIONS.md`.

## Cara menggunakan

Kerjakan satu phase atau satu vertical slice dalam satu waktu. Sebelum implementasi, coding agent harus menyebutkan dokumen yang dipakai, ruang lingkup, risiko, dan pemeriksaan yang akan dijalankan. Setelah implementasi, update dokumen bila perilaku atau keputusan produk berubah.
