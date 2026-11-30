# POS Frontend

Antarmuka web untuk backend POS (`../be-pos`): toko sembako satu cabang. Nama aplikasi: **Kita POS**.

## Menjalankan

Butuh Node.js 20.9 atau lebih baru dan backend yang sudah berjalan di `http://127.0.0.1:8090` (lihat README backend).

```bash
npm install
npm run dev          # http://localhost:3000
```

Produksi: `npm run build` lalu `npm start`. Dengan Docker: `docker compose up -d --build` (terbuka di `127.0.0.1:3000`, meneruskan ke backend pada host).

| Variabel | Bawaan | Arti |
|---|---|---|
| `API_URL` | `http://127.0.0.1:8090` | Backend yang diteruskan |
| `PORT` | `3000` | Harus cocok dengan `APP_ORIGIN` backend |
| `HOST` | `127.0.0.1` | Container memakai `0.0.0.0` |

Server web meneruskan `/api` dan `/health` ke backend, jadi browser hanya mengenal satu origin. Ia **menimpa** `X-Forwarded-For` dengan alamat klien; isi `TRUSTED_PROXIES` backend dengan alamat server web agar batas percobaan login dihitung per klien. Bila ada reverse proxy (HTTPS) **di depan** server web, isi juga `TRUSTED_PROXIES` server web dengan alamat proxy itu; tanpa itu semua pengguna terlihat dari satu alamat dan satu orang luar bisa menghabiskan batas percobaan masuk semua toko.

## Batasan saat ini

- Hanya `http://localhost:3000`. Akses dari HP lewat Wi-Fi toko butuh HTTPS, yang belum disiapkan; login tidak akan bertahan lewat `http://192.168.x.x` pada backend mode produksi.
- Tampilan HP diuji lewat simulasi ukuran layar, belum di perangkat asli. Scanner dan printer fisik belum diuji.
- Hitung kas tanpa melihat angka seharusnya hanya disembunyikan di layar; API tetap mengirimnya, dan penolakan "perlu catatan" memberi tahu bahwa hitungan tidak pas.
- Tanpa mode offline, diskon dan pelanggan.
- Impor Excel: Produk → Impor dari Excel (butuh izin ubah produk dan atur harga). Hanya menambah barang baru.
- Layar retur memakai satu cara pengembalian uang per retur; campuran tunai dan transfer dipecah menjadi dua retur.
- Retur supplier, koreksi harga dan kas: lihat tombol di rincian pembelian dan halaman Shift (butuh izin).

## Cara kerja yang perlu diketahui

- **Hasil tidak diketahui.** Penjualan, pembelian, perintah stok dan shift disimpan di perangkat sebelum dikirim. Bila jawaban tidak sampai, muncul spanduk di atas layar: **Periksa lagi** mengirim ulang permintaan yang sama persis sehingga tidak tercatat dua kali. Jangan membuang entri tanpa memeriksa riwayat.
- **Keranjang** disimpan per pengguna dan bertahan setelah muat ulang atau sesi habis.
- **Menu** mengikuti izin dari server; server tetap memeriksa setiap permintaan.
- Uang dan kuantitas diolah sebagai teks dan desimal exact; angka resmi selalu dari server.

## Pengembangan

```bash
npm run check        # tipe, lint, tes unit, build
npm run test:e2e     # Playwright terhadap backend asli
npm run gen:api      # buat ulang tipe dari ../be-pos/docs/swagger/swagger.json
```

`test:e2e` butuh Go, container `pos-postgres-1` dari Compose backend, dan Chromium (`npx playwright install chromium`). Ia membuang dan membuat ulang database **`pos_e2e`**, menjalankan backend di port 8092 dan web di 3010, lalu mematikannya. Database `pos` tidak disentuh.

```text
server.mjs, server/    server web dan proxy
src/app/               halaman
src/features/          auth, catalog, inventory, purchasing, shift, pos, sales, reports, settings
src/lib/               api, money, date, pending (transaksi belum pasti)
tests/e2e/             skenario Playwright
```

## Hasil review dan hal yang belum dikerjakan

Review independen menemukan 1 masalah kritis dan 7 penting; semuanya diperbaiki dengan tes. Yang ditunda:

- Pesan saat jaringan putus bersifat umum dan tanpa kode permintaan, juga pada layar baca.
- Logout yang gagal karena jaringan tidak diberitahukan; sesi di server masih berlaku sampai habis.
- Shift bisa ditutup saat masih ada transaksi belum pasti; hasil tutup yang dipulihkan tidak menampilkan selisih.
- Catatan tutup shift lebih dari 500 karakter diperlakukan seperti selisih.
- Label stok pada kartu kasir hilang untuk produk di luar 100 terakhir yang dimuat.
- Halaman web belum memasang Content-Security-Policy.
