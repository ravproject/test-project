# System Architecture & API Specification

## 1. Tech Stack (Fullstack)
- **Frontend**: **Nuxt.js** (Nuxt 3/4 + Vue 3 + TypeScript + Tailwind CSS) — mendukung SSR/CSR, auto-imports, dan `@nuxt/image` untuk optimasi gambar produk.
- **Backend / API**: **NestJS** (TypeScript) — arsitektur modular (*Modules, Controllers, Services, Guards, Pipes*) yang terstruktur untuk skala *enterprise*.
- **Database**: PostgreSQL (kuat untuk transaksi ACID dan *row-level locking* pada stok).
- **ORM**: Prisma ORM (atau TypeORM) terintegrasi dengan NestJS.
- **File Storage**: S3-Compatible Storage (AWS S3, Cloudflare R2, atau MinIO untuk lokal) untuk menyimpan gambar produk.
- **Validation**: `class-validator` + `class-transformer` (NestJS DTO) dan `Zod` / `VeeValidate` di Nuxt.js.

---

## 2. High-Level Architecture

```mermaid
flowchart LR
    Client["Nuxt.js Frontend (Vue 3 + Pinia)"] -->|REST API / JSON| API["NestJS Backend"]
    API -->|Prisma ORM| DB[("PostgreSQL")]
    API -->|Upload / Signed URL| Storage[("S3 / MinIO Storage")]
```

### Struktur Modular NestJS (Backend)
- `AuthModule`: Autentikasi JWT & RBAC (`ADMIN`, `STAFF`, `CUSTOMER`).
- `ProductsModule`: CRUD produk, varian, harga, diskon, dan upload gambar.
- `OrdersModule`: Pembuatan transaksi pembelian, validasi stok, dan pengurangan stok atomik.
- `StockOpnameModule`: Pembuatan sesi opname, input stok fisik, dan finalisasi penyesuaian stok.
- `PrismaModule`: Global database service & transaction management.

---

## 3. Core API Endpoints

### 3.1. Products
- `GET /api/products` — List produk (query: `search`, `page`, `limit`, `inStockOnly`).
- `GET /api/products/:id` — Detail produk beserta varian dan gambar.
- `POST /api/products` — Buat produk baru (beserta varian & upload gambar).
- `PUT /api/products/:id` — Update produk, varian, harga, dan diskon.
- `DELETE /api/products/:id` — Soft delete produk.

### 3.2. Orders (Pembelian & Auto-Deduct Stock)
- `POST /api/orders` — Membuat transaksi pembelian.
  - **Payload**: `{ items: [{ variantId, quantity }] }`
  - **Behavior**: Validasi stok → Lock row varian → Hitung harga & diskon di server → Kurangi stok → Catat `STOCK_MOVEMENTS` (`OUT`) → Return order.

### 3.3. Stock Opname
- `GET /api/stock-opnames` — List riwayat stock opname.
- `POST /api/stock-opnames` — Buat sesi stock opname baru (status `DRAFT`).
- `PUT /api/stock-opnames/:id/items` — Input/update `physical_stock` dan `notes` untuk item.
- `POST /api/stock-opnames/:id/finalize` — Finalisasi opname: update `stock` di `PRODUCT_VARIANTS` sesuai `physical_stock`, catat di `STOCK_MOVEMENTS` (`OPNAME_ADJUSTMENT`), ubah status jadi `COMPLETED`.


---

## Catatan Implementasi Aktual (Sinkronisasi Kode)
- **Auth & Keamanan**: `POST /api/auth/login` mengembalikan JWT HS256 (masa berlaku 8 jam). `JwtAuthGuard` dan `RolesGuard` diterapkan pada `ProductsController`, `OrdersController`, dan `StockOpnameController`. Backend juga menggunakan `helmet()` dan `@nestjs/throttler` (100 req/menit/IP).
- **Endpoint Tambahan**: `GET /api/orders` untuk riwayat transaksi, serta `GET /` untuk health check.
- **Frontend Stack Aktual**: Menggunakan Nuxt 4, Vue 3, Tailwind CSS, `shadcn-nuxt`, `reka-ui`, dan `lucide-vue-next`, dengan state `ref()` dan `useCookie()`. (`@nuxt/image`, `Pinia`, `Zod`/`VeeValidate`, dan `S3/MinIO` belum digunakan pada versi saat ini).
- **Concurrency Control**: Pengurangan stok pada `OrdersService.create` menggunakan *atomic conditional update* (`updateMany` dengan `stock: { gte: item.quantity }`) di dalam `prisma.$transaction`.
- **Endpoint & Modul Baru**:
  - `POST /api/products/upload`: Upload gambar produk (Multer disk storage ke `./uploads/` dengan static serving `/uploads/`).
  - `PUT /api/orders/:id` & `DELETE /api/orders/:id`: Edit dan hapus transaksi dengan sinkronisasi stok atomik + `StockMovement`.
  - `PUT /api/stock-opnames/:id` & `DELETE /api/stock-opnames/:id`: Edit tanggal dan hapus sesi opname `DRAFT`.
  - `StockMovementsModule` (`GET /api/stock-movements`): Query log perubahan stok dengan filter tipe, pencarian, dan tanggal.
- **Komponen UI Reusable (`frontend/components/`)**:
  - `AppDialogModal.vue` (+ `composables/useDialog.ts`): Modal konfirmasi dan alert global.
  - `ReceiptModal.vue`: Modal struk thermal 58mm reusable (dipakai di `index.vue` & `orders.vue`).
  - `PageHeader.vue` & `TablePagination.vue`: Header halaman standar dengan slot aksi dan kontrol pagination tabel reusable.
  - `ProductFormModal.vue`, `CartPanel.vue`, & `CheckoutModal.vue`: Modal form produk, panel keranjang kasir sticky/drawer, dan modal konfirmasi pembayaran dengan kalkulasi kembalian.
