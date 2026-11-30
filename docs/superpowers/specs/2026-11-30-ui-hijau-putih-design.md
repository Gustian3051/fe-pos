# Desain: UI Kita POS hijau-putih

Status: disetujui dan dikerjakan 2026-11-30, tanpa commit.

## Maksud

Tampilan frontend POS (Next.js, Tailwind 4, Radix; toko sembako satu cabang) dinilai kurang modern dan kurang mudah dipakai. Seluruh layar ditata ulang dengan perpaduan hijau dan putih, memanfaatkan card, modal, alert, dan komponen sejenis.

## Keputusan pemilik

- Cakupan: **tata ulang layar**. Susunan tiap layar boleh berubah; urutan kerja dan logika transaksi tetap.
- Gaya: **sidebar hijau tua**, area kerja terang, card putih (mockup `.superpowers/brainstorm/937-1796013980/content/gaya-hijau.html`, pilihan B).
- Nama dan logo: **Kita POS**.
- Cara: fondasi dulu, lalu layar per layar.

## Pendekatan

| Pendekatan | Untung rugi | Hasil |
|---|---|---|
| Fondasi sendiri (tema + komponen bersama), lalu layar per layar | Mengikuti mockup, tiap tahap bisa dilihat dan dites; komponen dibuat sendiri | **Dipilih** |
| Library komponen jadi (Mantine, Ant Design) | Komponen lengkap; tampilan dan tes banyak ditulis ulang, lebih berat, sulit persis mockup | Ditolak |
| Ganti warna dan komponen dasar saja | Murah; tidak memenuhi "tata ulang layar" | Ditolak |

## Bukan tujuan

- Mengubah panggilan API yang mengubah data, perhitungan uang/stok, izin, mekanisme transaksi belum pasti, atau penyimpanan keranjang.
- Backend (`../be-pos`).
- Mode gelap, grafik baru, foto produk, diskon, pelanggan, mode offline.
- Library UI atau animasi baru. `radix-ui` dan `lucide-react` yang sudah ada dipakai.

## Yang gagal walau "jadi"

- Kasir jadi lebih lambat: fokus kolom scan hilang, toast atau modal menelan ketikan scanner, atau produk yang muat di layar jauh berkurang.
- Pesan penting (barang tidak masuk keranjang, transaksi belum pasti, galat simpan) hanya muncul sebagai toast yang hilang sendiri.
- Struk dan bukti retur tercetak berbeda atau ikut mencetak bingkai aplikasi.

## Fondasi

**Warna** (token di `src/app/globals.css`; nilai boleh digeser demi kontras WCAG AA):

| Peran | Nilai awal |
|---|---|
| Sidebar | `#0f3d27`, teks `#d6ebdd` |
| Menu aktif | `#22c55e`, teks `#06210f` |
| Tombol utama, tautan, fokus | hijau `#15803d` |
| Latar / card | `#f6f8f7` / `#ffffff` |
| Teks / garis | `#13231a` / `#e3ebe6` |
| Bahaya / peringatan / info | merah, kuning tua, biru (tetap beda dari hijau) |

Font tetap font sistem. Angka uang di tabel dan total memakai angka selebar sama (tabular).

**Logo:** `src/assets/kita-pos-logo.png` (di `src/` karena Dockerfile tidak menyalin `public/`) diambil dari commit `f448e01`, dipangkas ruang putihnya, (hijau tua, "K pos."). Di sidebar hijau tua diletakkan di atas kotak putih. Judul halaman "Kita POS", favicon dari logo/huruf K.

**Komponen bersama:**
- Card (header, isi, aksi) dan kartu statistik berikon.
- Badge status (aktif, nonaktif, stok menipis, selisih, shift terbuka).
- Alert empat nada (sukses, info, peringatan, bahaya) dengan ikon; menggantikan kotak buatan tangan.
- Toast untuk konfirmasi sukses ringan saja ("Tersimpan", "masuk keranjang" tetap juga diumumkan ke pembaca layar).
- Modal: header, isi bergulir, footer tombol tetap; di HP menjadi lembar dari bawah. Tombol tutup berlabel "Tutup", minimal 44 px.
- Modal konfirmasi.
- Skeleton pengganti "Memuat…", dan tampilan data kosong dengan ikon, penjelasan, dan tombol aksi bila ada.
- Tombol, input, select, tab, tabel, header halaman (judul, keterangan, aksi), bilah filter.

## Kerangka aplikasi

- Desktop: sidebar hijau tua (logo, menu berikon sesuai izin, di bawah nama pengguna, Ganti password, Keluar). Header halaman di area kerja.
- HP: header dengan logo dan tombol menu; menu menjadi laci samping.
- Spanduk transaksi belum pasti tetap paling atas, bergaya alert peringatan, isinya tidak diubah.

## Layar (urutan pengerjaan)

1. **Kasir:** kolom cari/scan besar; chip kategori (filter `category_id` pada `/products`, satu-satunya tambahan fungsi); card produk dengan kotak inisial, harga, stok, badge; panel keranjang dengan kontrol jumlah, total besar, tombol Bayar; modal pilih satuan, pembayaran (pilihan nominal cepat, kembalian menonjol), dan sukses; kartu "Buka shift" bila belum ada shift.
2. **Dashboard:** kartu statistik berikon, card stok menipis dan shift terakhir, filter rentang.
3. **Penjualan:** daftar dengan bilah filter, rincian dalam card, struk dalam bingkai pratinjau, retur dalam modal.
4. **Produk:** daftar, rincian (card per satuan), tambah, impor (langkah-langkah terlihat), master.
5. **Persediaan:** daftar dengan badge stok, rincian, perintah stok dalam modal.
6. **Pembelian:** daftar, supplier, form dalam card bertahap secara visual (tetap satu halaman), rincian dan koreksi.
7. **Shift:** card status shift, kas masuk/keluar, riwayat.
8. **Laporan:** tab, kartu ringkasan, tabel.
9. **Pengaturan:** tab dan form dalam card.
10. **Login:** layar terbelah (panel hijau berlogo, form dalam card); di HP satu kolom.

Di semua daftar: tabel dalam card dengan header lembut dan sorot baris; di HP tetap bisa digulir mendatar.

**Konfirmasi baru** hanya untuk: Kosongkan keranjang, Keluar, Nonaktifkan barcode. Dialog dan centang konfirmasi yang sudah ada tetap.

## Batasan dan pembuktian

- Nama aksesibel yang dipakai tes dipertahankan (label isian, nama tombol, `nav` "Menu utama", region "Keranjang" dan "Transaksi belum pasti", list "Daftar produk", `role=alert`/`status`). Bila terpaksa berubah, tesnya disesuaikan dan disebutkan.
- Target sentuh minimal 44 px; fokus keyboard terlihat; berlaku di lebar HP.
- `npm run check` hijau tiap tahap; `npm run test:e2e` (butuh Go, Postgres backend, Chromium) di akhir. Bila e2e tidak bisa jalan, itu dilaporkan.
- Tiap layar dilihat di browser pada lebar desktop dan HP.
- Kepadatan Kasir (keputusan pembuat): bandingkan sebelum dan sesudah pada 1366×768 dan lebar HP; kotak inisial dikecilkan atau dipindah ke samping teks sebelum menerima jumlah produk terlihat yang jauh berkurang.
- Tanpa commit (keputusan pemilik); cadangan sebelum perombakan di `d:/project/fe-pos-backup-ui-20261130`.

## Diserahkan ke pembuat

Ukuran, jarak, radius, bayangan, pilihan ikon, struktur berkas komponen, teks keterangan (bahasa Indonesia), dan breakpoint.
