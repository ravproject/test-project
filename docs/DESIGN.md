# UI/UX Design Specification

Dokumen ini mendefinisikan standar desain antarmuka (*User Interface*) dan pengalaman pengguna (*User Experience*) untuk aplikasi **Inventory & Mini-POS (Nuxt.js)**.

---

## 1. Design Principles & UI System
- **UI Component Library**: Menggunakan **shadcn-vue** (`shadcn-nuxt`) di atas **Tailwind CSS** dengan komponen lokal di `frontend/components/ui/`.
- **Clean & Scannable**: Fokus pada keterbacaan nama produk, SKU, harga (asli vs diskon), dan status stok.
- **Instant Visual Feedback**:
  - Badge stok: **Hijau** (Tersedia), **Kuning** (Menipis $\le 5$), **Merah** (Habis / `0`).
  - Harga diskon: Harga asli dicoret (*strikethrough*) dengan warna abu-abu, harga final ditebalkan.
- **Pessimistic UI untuk Aksi Kritis**: Tombol *Checkout / Beli* dan *Finalize Stock Opname* menampilkan *loading spinner* dan dinonaktifkan sementara hingga server NestJS merespons sukses.

---

## 2. Layout & Navigation
Menggunakan **Top Navigation Bar** yang responsif (desktop & mobile):
1. **Katalog & Kasir (`/`)** — Daftar produk, filter pencarian, pemilihan varian, keranjang belanja (*cart*), dan tombol **Beli** (otomatis memotong stok).
2. **Kelola Produk (`/products`)** — Tabel/list produk dengan aksi **Tambah**, **Edit** (gambar, varian, harga, diskon), dan **Hapus** (*soft delete*).
3. **Stock Opname (`/opname`)** — Daftar sesi Stock Opname, tombol **Buat Sesi Opname Baru**, input stok fisik, kalkulasi selisih otomatis, dan tombol **Finalize**.
4. **Riwayat Transaksi (`/orders`)** — Daftar transaksi pembelian beserta detail item, kuantitas, status, dan total pembayaran.
5. **Login (`/login`)** — Halaman autentikasi dengan form username/password dan tombol login cepat (Admin / Staff).

---

## 3. Halaman Utama & Komponen Kunci

### 3.1. Katalog Produk & Pembelian (`/`)
- **Search Bar**: Pencarian real-time berdasarkan nama produk atau SKU.
- **Product Card**:
  - Thumbnail gambar produk (rasio `1:1`, fallback placeholder jika kosong).
  - Nama produk + *Variant Selector* (dropdown/pill jika varian > 1).
  - Harga: Tampilkan badge diskon (misal `-10%` atau `-Rp 15.000`), harga coret, dan harga final.
  - Sisa stok varian terpilih.
  - Tombol **+ Tambah ke Keranjang** (otomatis *disabled* jika stok `0`).
- **Cart Drawer / Panel**:
  - Daftar item yang akan dibeli, kontrol `+` / `-` qty (dibatasi maksimal sesuai stok tersedia), total harga, dan tombol **Proses Pembelian**.

### 3.2. Form Produk (`/products/new` & `/products/:id`)
- **Informasi Dasar**: Nama Produk, Deskripsi, Status Aktif.
- **Gambar Produk**: Input URL gambar (atau upload) dengan preview thumbnail dan opsi set *Primary Image*.
- **Varian, Harga & Diskon (Dynamic Repeater)**:
  - User dapat menambah/menghapus baris varian (minimal 1 varian *Default*).
  - Kolom per varian: `SKU`, `Nama Varian`, `Harga Normal`, `Tipe Diskon (NONE / PERCENTAGE / FIXED)`, `Nilai Diskon`, `Stok Awal`, serta *live preview* **Harga Final**.

### 3.3. Stock Opname (`/opname`)
- **Tabel Rekonsiliasi**:
  - Kolom: `Produk & Varian (SKU)` | `Stok Sistem` | `Stok Fisik (Input)` | `Selisih (+/-)` | `Catatan`.
  - Selisih dihitung otomatis di UI (`physicalStock - systemStock`):
    - `+` (Hijau): Stok fisik lebih banyak.
    - `-` (Merah): Stok fisik lebih sedikit.
    - `0` (Abu-abu): Sesuai.
- **Aksi**: Simpan Draft (`PUT /api/stock-opnames/:id/items`) atau Finalize (`POST /api/stock-opnames/:id/finalize`) dengan konfirmasi dialog.
