# ZaneApp

Prototipe web ZaneApp menggunakan React + TypeScript untuk melihat jadwal salat dari AlAdhan dan cuaca saat ini dari Open-Meteo.

## Jalankan project

```bash
npm install
npm run dev
```

Buka URL lokal yang ditampilkan Vite di terminal. Build production dapat diperiksa dengan `npm run build`.

Jadwal menggunakan API AlAdhan tanpa API key. Parameter `method=20` memakai metode perhitungan Singapore; hasil waktu dapat berbeda dari jadwal resmi lokal. Cuaca diambil dari Open-Meteo: pencarian kota mengubah nama kota menjadi koordinat, lalu koordinat digunakan untuk meminta data cuaca. API Open-Meteo tidak memerlukan API key untuk penggunaan gratis dan evaluasi.
