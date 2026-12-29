# Kebijakan Privasi ZaneApp

Terakhir diperbarui: 29 Desember 2026

ZaneApp adalah aplikasi asisten pribadi untuk keuangan, jadwal, catatan, kebiasaan, dan ibadah. Dokumen ini menjelaskan data apa yang dikumpulkan, bagaimana digunakan, dan hak pengguna.

## Data yang kami kumpulkan

1. **Akun**: alamat email dan ID pengguna dari Supabase Auth. Kata sandi dikelola Supabase Auth dan tidak pernah dibaca aplikasi.
2. **Data yang kamu masukkan sendiri**:
   - Keuangan: dompet, kategori, transaksi, transfer, anggaran, target tabungan, utang/piutang, transaksi berulang.
   - Planner: tugas, agenda, catatan, kebiasaan dan lognya.
   - Pengaturan salat: lokasi tersimpan, metode perhitungan, penyesuaian menit, preferensi notifikasi.
   - Percakapan Asisten AI beserta usulan transaksi/tugas/agenda yang belum dikonfirmasi.
3. **Lokasi (opsional)**: saat kamu menekan "Pakai lokasi saat ini", koordinat dibaca dari perangkat dan dikirim ke layanan cuaca Open-Meteo untuk cuaca dan dipakai menghitung jadwal salat. Kamu bisa menolak izin lokasi; aplikasi tetap bisa dipakai dengan lokasi manual.
4. **Token notifikasi**: token push Expo jika kamu mengaktifkan push.
5. **Data penggunaan AI**: jumlah permintaan harian (kuota 10/hari) yang disimpan di database.

Kami tidak menjual data, tidak menampilkan iklan, dan tidak memakai pelacak pihak ketiga.

## Penggunaan data

- Menyajikan fitur aplikasi (ringkasan keuangan, jadwal, pengingat, cuaca, jadwal salat).
- Memproses pesan Asisten AI, termasuk mengirim teks pesan dan ringkasan keuangan yang relevan ke penyedia model melalui **OpenRouter** agar jawaban dibuat. Usulan AI tidak disimpan sebagai transaksi/tugas/agenda tanpa konfirmasi eksplisitmu.
- Mengirim notifikasi pengingat yang kamu aktifkan (salat dan tugas).

## Keamanan

- Semua tabel pengguna dilindungi Row Level Security: setiap pengguna hanya bisa membaca/menulis datanya sendiri.
- Kunci API model AI, kunci service-role, dan rahasia cron hanya disimpan sebagai secret server (Supabase Edge Functions / Vault), tidak pernah di aplikasi.
- Koneksi memakai HTTPS.

## Penyimpanan & penghapusan

- Data disimpan di proyek Supabase (sebagai prosesor data) selama akunmu aktif.
- Kamu dapat **mengekspor seluruh data akun** ke JSON kapan pun dari Profil → Data & akun.
- Kamu dapat **menghapus akun secara permanen** dari Profil → Data & akun. Penghapusan akun memakai fungsi server yang menghapus data pengguna beserta autentikasinya dan tidak dapat dibatalkan.

## Anak-anak

Aplikasi tidak ditujukan untuk anak di bawah 13 tahun.

## Perubahan kebijakan

Perubahan material akan diberitahukan melalui pembaruan aplikasi atau catatan di dalam aplikasi.

## Kontak

Pertanyaan tentang privasi: [ISI EMAIL KONTAK PENGELOLA]
