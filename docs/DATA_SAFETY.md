# Data Safety Play Console — panduan pengisian

Sesuaikan dengan kebijakan privasi di `docs/PRIVACY_POLICY.md`.

## Data yang dikumpulkan / dibagikan

| Kategori Play | Data | Dikumpulkan | Dibagikan | Tujuan | Wajib? |
| --- | --- | --- | --- | --- | --- |
| Personal info | Email | Ya | Tidak | Akun, autentikasi | Wajib |
| Financial info | Riwayat transaksi keuangan, anggaran, utang | Ya | Tidak | Fitur aplikasi | Opsional (diisi user) |
| Messages | Pesan Asisten AI | Ya | Ya ke OpenRouter (diproses) | Fitur AI | Opsional |
| Photos/videos, Files | Tidak ada eksplisit; impor/ekspor JSON dipilih user | Tidak disimpan server | Tidak | - | - |
| Location | Perkiraan lokasi (dari izin GPS) | Ya (disimpan sebagai lokasi salat) | Ya ke Open-Meteo untuk cuaca | Cuaca, jadwal salat | Opsional |
| App activity | Catatan, tugas, agenda, habit | Ya | Tidak | Fitur planner | Opsional |
| Device or other IDs | Token push Expo | Ya | Ya ke Expo (pengiriman notifikasi) | Notifikasi | Opsional |
| App info & performance | Tidak ada analytics/pelacak | Tidak | Tidak | - | - |

## Jawaban formulir utama

- Enkripsi data saat transit: **Ya** (HTTPS).
- Enkripsi data saat disimpan: **Ya** (Supabase terenkripsi at-rest).
- Pengguna dapat meminta penghapusan data: **Ya** — tersedia langsung di aplikasi (Profil → Hapus akun).
- Mematuhi Families Policy: **Tidak ditujukan untuk anak**.
- Iklan: **Tidak ada**.
- Tracking: **Tidak ada**.
- Kebijakan privasi URL: unggah/tautkan `PRIVACY_POLICY.md` (host di GitHub Pages / situs publik) dan isi email kontak yang valid sebelum submit.

## Sebelum submit

1. Ganti `[ISI EMAIL KONTAK PENGELOLA]` di kebijakan privasi dengan email aktif.
2. Publikasikan kebijakan privasi di URL publik (https).
3. Pastikan bagian Location di form konsisten: hanya dikirim saat user menekan "Pakai lokasi saat ini".
4. Isi alamat kebijakan privasi di Play Console → App content → Privacy policy.
