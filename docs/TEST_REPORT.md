# Laporan Pengujian E2E Playwright — MiniPOS

- **Tanggal Uji**: 2026-12-09
- **Environment**: `http://localhost:3000` (Frontend Nuxt 4) & `http://localhost:3001` (Backend NestJS + PostgreSQL)
- **Mode**: Playwright `--headed` (Chromium)
- **Hasil Akhir**: **5 / 5 Skenario LULUS** (Total durasi: `29.4s`)

## Rincian Skenario yang Diuji

| No | Modul & Skenario | Kasus Uji (Positive & Negative) | Status | Durasi |
| :--- | :--- | :--- | :---: | :---: |
| 1 | **Auth & Role** (`/login`) | - Tombol submit nonaktif saat field kosong<br>- Error merah saat username/password salah<br>- Login `STAFF` menyembunyikan menu & memblokir akses `/products`<br>- Logout & login `ADMIN` menampilkan menu `/products` | **LULUS** | `7.1s` |
| 2 | **Katalog & Kasir** (`/`) | - Switch tampilan **Grid ↔ List** & persist setelah `reload()`<br>- Filter stok (`Tersedia`, `Stok Menipis (≤5)`, `Habis`, `Semua`)<br>- Scan barcode tidak dikenal menampilkan pesan error<br>- Tambah ke keranjang, `CheckoutModal` (kurang bayar menonaktifkan tombol, `Uang Pas` mengaktifkan)<br>- Selesai checkout menampilkan `ReceiptModal` 58mm (`STATUS LUNAS`) | **LULUS** | `5.8s` |
| 3 | **Kelola Produk** (`/products`) | - Tambah produk baru dengan `barcode`<br>- Filter pencarian nama/SKU/barcode<br>- Filter `BaseSelect` status stok & limit (`10 / hal` → `20 / hal`)<br>- Hapus produk via `AppDialogModal` | **LULUS** | `5.7s` |
| 4 | **Stock Opname** (`/opname`) | - Buat sesi opname baru (`DRAFT`)<br>- Simpan draft menampilkan `AppDialogModal` alert (`OK`)<br>- Hapus sesi `DRAFT` via `AppDialogModal` confirm | **LULUS** | `3.6s` |
| 5 | **Riwayat Transaksi & Log Stok** (`/orders`, `/logs`) | - Filter `BaseSelect` metode pembayaran (`CASH` ↔ `Semua Pembayaran`)<br>- Cetak struk menampilkan `ReceiptModal` 58mm<br>- Halaman `/logs` menampilkan kolom **Oleh** & filter `BaseSelect` tipe (`OUT (Penjualan)` ↔ `Semua Tipe`) | **LULUS** | `5.0s` |
