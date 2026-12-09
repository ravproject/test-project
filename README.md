# Mini-POS & Inventory Management System

Sistem manajemen produk, inventaris, kasir (POS), dan *stock opname* berbasis **NestJS**, **Nuxt 4**, **Prisma ORM**, dan **PostgreSQL**.

## Tech Stack
- **Backend**: NestJS, TypeScript, Prisma ORM (v7 + `@prisma/adapter-pg`), PostgreSQL, Vitest, Oxlint
- **Frontend**: Nuxt 4, Vue 3, Tailwind CSS, `shadcn-nuxt`, `lucide-vue-next`, Vitest
- **Database**: PostgreSQL 16+

## Struktur Proyek
```text
├── backend/          # NestJS API (port 3001)
├── frontend/         # Nuxt 4 Web App (port 3000)
├── docs/             # Dokumentasi (PRD, ARCHITECTURE, SCHEMA, DESIGN, SECURITY, dll.)
└── docker-compose.yml
```

## Fitur Utama
- **Autentikasi & Role**: Login untuk `ADMIN` (`admin` / `admin123`) dan `STAFF` (`staff` / `staff123`), dengan pembatasan akses menu Kelola Produk khusus `ADMIN`.
- **Katalog & Kasir (`/`)**: Grid produk 4 kolom, filter status stok, pencarian nama/SKU, keranjang pembelian, pilihan metode pembayaran (`CASH`, `DEBIT`, `ONLINE`, `LAINNYA`), serta cetak struk thermal 58mm.
- **Kelola Produk (`/products`)**: CRUD produk, varian, harga, diskon (`PERCENTAGE` / `FIXED`), dan *soft delete*.
- **Stock Opname (`/opname`)**: Buat sesi opname, input stok fisik, kalkulasi selisih otomatis, dan *finalize* untuk menyesuaikan stok sistem.
- **Riwayat Transaksi (`/orders`)**: Daftar transaksi pembelian lengkap dengan rincian item, metode pembayaran, dan total.

## Menjalankan Secara Lokal

### 1. Database (PostgreSQL)
Pastikan PostgreSQL berjalan di `localhost:5432` dan buat database `minipos_db`.
Atur `backend/.env`:
```env
DATABASE_URL="postgresql://postgres:root@localhost:5432/minipos_db?schema=public"
PORT=3001
```

### 2. Backend
```bash
cd backend
npm install
npx prisma db push
npx prisma generate
npx tsx prisma/seed.ts   # opsional: isi data simulasi
npm run start:dev
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```

Buka `http://localhost:3000` di browser.

## Testing & Build
```bash
# Backend
cd backend
npm test
npm run build
npm run lint

# Frontend
cd frontend
npx vitest run
npm run build
```
