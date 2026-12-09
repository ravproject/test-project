# Product Requirements Document (PRD)
## Project: Inventory & Product Management System (Mini-POS / E-Commerce Core)

---

## 1. Overview & Objectives
Sistem manajemen produk dan inventaris yang memungkinkan admin/staf mengelola katalog produk (termasuk varian, harga, diskon, dan gambar), memproses pembelian dengan pengurangan stok otomatis secara *real-time*, serta melakukan **Stock Opname** untuk rekonsiliasi stok fisik dan stok sistem.

### Target Users
- **Admin / Store Owner**: Mengelola produk, harga, diskon, melihat laporan, dan menyetujui/melakukan stock opname.
- **Staff / Kasir**: Melihat daftar produk, memproses transaksi pembelian/penjualan, dan melakukan input stock opname.
- **Customer (Opsional / Storefront)**: Melihat daftar produk, memilih varian, dan melakukan pembelian.

---

## 2. Scope & Core Features

### 2.1. Manajemen Produk (CRUD)
- **Create Product**: Menambahkan produk baru dengan informasi:
  - Nama produk, SKU/Kode produk, Deskripsi, Kategori.
  - Status aktif/non-aktif (*soft delete* / archive).
  - **Gambar Produk**: Upload gambar (multiple images, 1 primary thumbnail).
  - **Varian Produk (Opsional/Fleksibel)**: Produk dapat memiliki varian (misal: Ukuran `S, M, L` atau Warna `Merah, Biru`) atau *single variant* (default). Setiap varian memiliki SKU, harga, dan stok masing-masing.
- **Read / List Product**:
  - Menampilkan daftar produk dengan paginasi, pencarian (nama/SKU), filter (kategori, status stok: tersedia/menipis/habis), dan sorting (harga, stok, terbaru).
  - Menampilkan harga asli, persentase/nominal diskon, dan harga setelah diskon.
- **Update Product**: Mengubah detail produk, gambar, varian, harga, dan diskon.
- **Delete Product**: Menghapus produk menggunakan *soft delete* (`deleted_at`) agar histori transaksi dan stock opname tetap valid.

### 2.2. Harga & Diskon
- Setiap produk/varian memiliki `base_price` (harga normal).
- Mendukung konfigurasi diskon per produk/varian:
  - **Tipe Diskon**: Persentase (`PERCENTAGE`, misal 10%) atau Nominal Tetap (`FIXED`, misal Rp 15.000).
  - **Periode Diskon (Opsional)**: `discount_start_at` dan `discount_end_at`.
  - Sistem otomatis menghitung `final_price` yang ditampilkan ke user dan digunakan saat transaksi.

### 2.3. Transaksi Pembelian & Pengurangan Stok Otomatis
- User/Kasir dapat membuat transaksi pembelian dengan memilih 1 atau lebih produk/varian beserta kuantitas (`qty`).
- **Validasi Stok**: Sistem wajib mengecek ketersediaan stok sebelum transaksi diproses. Jika `qty > available_stock`, transaksi ditolak dengan pesan error yang jelas.
- **Pengurangan Stok Otomatis**: Saat transaksi berhasil (`PAID` / `COMPLETED`), stok pada varian/produk terkait otomatis berkurang sesuai `qty` secara atomik (menggunakan *database transaction* untuk mencegah *race condition* / *overselling*).
- **Stock Ledger / Movement**: Setiap pengurangan stok tercatat di log pergerakan stok (`STOCK_OUT` dengan referensi `order_id`).

### 2.4. Stock Opname
- Fitur untuk mencocokkan stok di sistem dengan stok fisik di gudang/toko.
- **Alur Stock Opname**:
  1. Admin/Staff membuat sesi Stock Opname (bisa per produk tertentu atau seluruh produk).
  2. Sistem mencatat `system_stock` saat sesi dimulai.
  3. Staff menginput `physical_stock` (hasil hitung fisik) dan catatan/alasan selisih (misal: rusak, hilang, salah input).
  4. Sistem menghitung `difference = physical_stock - system_stock`.
  5. Setelah dikonfirmasi/disetujui (*Finalize*), stok sistem otomatis disesuaikan menjadi `physical_stock` dan tercatat di `stock_movements` sebagai `OPNAME_ADJUSTMENT`.

---

## 3. Non-Functional Requirements
- **Performance**: List produk dengan paginasi harus merespons `< 300ms`.
- **Data Integrity**: Tidak boleh terjadi *negative stock* atau *race condition* saat 2 pembeli membeli produk terakhir secara bersamaan.
- **Usability**: UI responsif (dapat diakses dari desktop maupun mobile/tablet saat melakukan stock opname di gudang).
- **Auditability**: Setiap perubahan stok (penjualan, restock, opname) harus memiliki jejak audit (siapa, kapan, berapa, alasan).

---

## 4. User Stories (Ringkasan)
| ID | Role | User Story | Acceptance Criteria |
| :--- | :--- | :--- | :--- |
| US-01 | Admin | Sebagai Admin, saya ingin menambah produk beserta gambar, varian, harga, dan diskon. | Produk tersimpan di DB, gambar terupload, harga final terhitung otomatis. |
| US-02 | User/Kasir | Sebagai User, saya ingin melihat daftar produk dengan filter dan pencarian. | List produk tampil dengan thumbnail, harga coret (jika diskon), dan sisa stok. |
| US-03 | Kasir/Buyer | Sebagai Pembeli, ketika saya membeli produk, stok otomatis berkurang. | Stok berkurang sesuai qty; jika stok 0, tombol beli non-aktif / ditolak API. |
| US-04 | Admin/Staff | Sebagai Staff, saya ingin melakukan stock opname untuk menyesuaikan stok fisik. | Selisih stok terhitung otomatis, stok sistem terupdate setelah finalize, dan tercatat di log. |


---

## Catatan Implementasi Aktual (Sinkronisasi Kode)
- **Autentikasi & Role**: Login tersedia via `/login` (`POST /api/auth/login`) untuk `ADMIN` dan `STAFF` dengan proteksi `JwtAuthGuard` + `RolesGuard` di backend serta `auth.global.ts` di frontend.
- **Riwayat Transaksi & Pembayaran**: Tersedia halaman `/orders` (`GET /api/orders`) serta pilihan `paymentMethod` (`CASH`, `DEBIT`, `ONLINE`, `LAINNYA`) saat checkout.
- **Cetak Struk Thermal**: Halaman kasir (`/`) menyediakan modal struk thermal 58mm dengan dukungan `@media print`.
- **Status Fitur Opsional / Future**: Upload file ke S3/MinIO (saat ini menggunakan input URL gambar), Kategori Produk, Periode Diskon (`discount_start_at`/`discount_end_at`), Sorting katalog, dan Pagination UI tercatat sebagai pengembangan lanjutan.
- **Pembaruan Fitur POS & Inventaris**:
  - **Riwayat Transaksi (`/orders`)**: Mendukung filter (No. Order, metode pembayaran, rentang tanggal), cetak struk thermal 58mm, edit transaksi (sinkronisasi stok otomatis), dan hapus transaksi (pengembalian stok).
  - **Upload Gambar Produk**: `POST /api/products/upload` untuk upload file gambar lokal (`/uploads/`) dengan preview di modal produk.
  - **Barcode & Tampilan Katalog**: Mendukung kode `barcode` per varian, scan barcode/SKU di kasir (`/`), serta tombol switch tampilan **Grid (Kartu)** vs **List**.
  - **Stock Opname (`/opname`)**: Mendukung tanggal opname (`opnameDate`), edit tanggal, dan hapus opname berstatus `DRAFT`.
  - **Log Perubahan Stok (`/logs`)**: Halaman rekam jejak `stock_movements` (`GET /api/stock-movements`) dengan filter tipe, pencarian, dan tanggal.
