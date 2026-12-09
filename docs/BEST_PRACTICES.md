# Engineering Best Practices

Panduan standar kualitas kode, arsitektur, dan alur kerja untuk menjaga project tetap *maintainable*, *scalable*, dan minim bug.

---

## 1. Database & Transaction Best Practices
- **Atomic Transactions**: Setiap operasi yang mengubah lebih dari satu tabel (contoh: `POST /api/orders` mengubah `orders`, `order_items`, `product_variants`, dan `stock_movements`; atau `finalize` stock opname) **wajib** dibungkus dalam `db.$transaction(...)`.
- **Soft Deletes**: Gunakan kolom `deleted_at` pada tabel `products` dan `product_variants`. Jangan gunakan `DELETE FROM` secara permanen karena akan merusak relasi histori transaksi (`order_items`) dan laporan keuangan.
- **Indexing**: Pastikan kolom yang sering dicari/di-join memiliki index: `products.name`, `product_variants.sku`, `orders.order_number`, dan semua *Foreign Keys*.
- **Tipe Data Uang**: Gunakan `DECIMAL(12, 2)` atau simpan dalam satuan terkecil (`INTEGER` / sen) untuk menghindari *floating-point precision error* pada perhitungan harga dan diskon.

---

## 2. Backend & API Design (NestJS)
- **Modular Architecture**: Pisahkan fitur ke dalam NestJS Modules (`ProductsModule`, `OrdersModule`, `StockOpnameModule`, `AuthModule`).
  - `Controller`: Menangani HTTP request/response, validasi DTO (`ValidationPipe` + `class-validator`), dan Guards (`@UseGuards(JwtAuthGuard, RolesGuard)`).
  - `Service`: Berisi *business logic* (hitung diskon, cek stok, transaksi opname).
  - `PrismaService / Repository`: Akses database dan manajemen transaksi.
- **Idempotency pada Transaksi**: Pertimbangkan penggunaan `idempotency_key` (via header atau payload) pada `POST /api/orders` agar jika user tidak sengaja klik tombol "Beli" 2 kali (double submit), stok tidak terpotong dua kali.
- **Consistent Error Response**: Gunakan NestJS **Exception Filters** (`HttpExceptionFilter`) agar format error seragam:
  ```json
  {
    "success": false,
    "error": {
      "code": "INSUFFICIENT_STOCK",
      "message": "Stok untuk varian Merah - L tidak mencukupi (tersisa 2)."
    }
  }
  ```

---

## 3. Frontend Best Practices (Nuxt.js)
- **State & Data Fetching**:
  - Gunakan `useFetch` / `useAsyncData` untuk *list produk* dengan dukungan *caching*, *pagination*, dan *reactive query params*.
  - Gunakan **Pinia** untuk state global (seperti keranjang belanja / cart atau session user).
- **Optimistic UI vs Pessimistic UI**:
  - Untuk *checkout / beli* dan *finalize stock opname*, gunakan **Pessimistic UI** (tampilkan loading state, disable tombol submit sampai NestJS API merespons sukses) untuk mencegah data tidak sinkron.
- **Image Optimization**: Gunakan `@nuxt/image` (`<NuxtImg>`) yang mendukung *lazy loading* dan *resizing* agar halaman list produk tetap cepat meski banyak gambar.
- **Reusable Discount Helper**: Buat composable/utility (`utils/pricing.ts`) untuk menghitung harga setelah diskon (`calculateFinalPrice(price, discountType, discountValue)`) agar tampilan di UI selalu konsisten dengan perhitungan di NestJS.

---

## 4. Testing Strategy
- **Unit Tests**: Uji fungsi-fungsi krusial seperti `calculateFinalPrice` (diskon persentase, diskon nominal, diskon > harga asli tidak boleh minus) dan kalkulasi selisih stock opname.
- **Integration Tests**:
  - Uji alur `POST /api/orders`: pastikan stok berkurang dan `stock_movements` bertambah.
  - Uji **Concurrency**: Simulasikan 2 request bersamaan membeli 1 stok tersisa — pastikan hanya 1 yang berhasil dan 1 lagi gagal dengan `INSUFFICIENT_STOCK`.
  - Uji alur `Stock Opname`: Draft -> Input fisik -> Finalize -> Pastikan stok berubah sesuai fisik.

---

## 5. Git & Development Workflow
- **Conventional Commits**: Gunakan format commit yang jelas (`feat: add stock opname finalize endpoint`, `fix: prevent negative stock on concurrent orders`).
- **Environment Variables**: Jangan pernah commit file `.env` ke repository. Sediakan `.env.example` sebagai template.
