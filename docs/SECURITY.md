# Security Guidelines & Threat Mitigation

Dokumen ini mengatur standar keamanan yang wajib diterapkan pada pengembangan aplikasi manajemen produk, transaksi, dan stock opname.

---

## 1. Authentication & Authorization (RBAC)
- **Authentication**: Gunakan JWT (*short-lived access token* + *HttpOnly, Secure, SameSite=Strict refresh token*) atau session berbasis cookie yang aman.
- **Role-Based Access Control (RBAC)**:
  - `ADMIN`: Akses penuh (CRUD Produk, Harga/Diskon, Finalize Stock Opname, Lihat Laporan).
  - `STAFF`: Melihat produk, membuat transaksi, membuat draft stock opname.
  - `CUSTOMER` (jika ada storefront): Hanya `GET /api/products` dan `POST /api/orders`.
- **Principle of Least Privilege**: Setiap endpoint wajib memverifikasi *role* user di middleware sebelum mengeksekusi *business logic*.

---

## 2. Data Integrity & Concurrency Security (Anti-Overselling)
- **Server-Side Price & Discount Calculation**:
  - **JANGAN PERNAH** mempercayai `price`, `discount`, atau `total_amount` yang dikirim dari frontend/client saat checkout (`POST /api/orders`).
  - Selalu ambil harga dan diskon terbaru langsung dari database di sisi server.
- **Race Condition Prevention**:
  - Gunakan **Database Transaction** dengan **Pessimistic Locking** (`SELECT ... FOR UPDATE`) atau **Atomic Conditional Update** (`UPDATE product_variants SET stock = stock - $qty WHERE id = $id AND stock >= $qty`) saat memproses pembelian.
  - Ini mencegah stok menjadi minus jika ada 2 request pembelian bersamaan untuk 1 item terakhir.

---

## 3. File Upload Security (Gambar Produk)
- **Validasi Tipe File**: Jangan hanya cek ekstensi file (`.jpg`, `.png`), tapi validasi **MIME type** dan **Magic Bytes** di sisi server. Hanya izinkan `image/jpeg`, `image/png`, `image/webp`.
- **Batasi Ukuran File**: Maksimal `2MB - 5MB` per gambar untuk mencegah *Denial of Service (DoS)* pada storage/bandwidth.
- **Rename File**: Generate nama file acak menggunakan `UUID` saat menyimpan ke storage agar terhindar dari *Path Traversal* dan *Overwrite* file.
- **Isolasi Storage**: Simpan gambar di Object Storage (S3/R2/MinIO) dan sajikan melalui CDN, jangan simpan di folder eksekusi server.

---

## 4. Input Validation & Injection Prevention
- **Strict Schema Validation**: Validasi semua input API menggunakan library seperti `Zod` atau `Joi` (misal: `quantity` harus integer positif `>= 1`, `price >= 0`, `discount_value >= 0`).
- **SQL Injection**: Gunakan parameterized queries melalui ORM (Prisma/Drizzle) dan hindari *raw SQL string concatenation*.
- **XSS Prevention**: Sanitasi deskripsi produk jika mendukung HTML/Rich Text, atau gunakan plain text / Markdown yang di-escape saat render.

---

## 5. Audit Trail & Rate Limiting
- **Immutable Audit Log**: Tabel `STOCK_MOVEMENTS` bersifat *append-only* (tidak boleh di-update atau di-delete) untuk menjaga integritas audit jika terjadi kecurangan/selisih stok.
- **Rate Limiting**: Terapkan `@nestjs/throttler` (`ThrottlerGuard`, default `100 req/menit/IP`) secara global untuk mencegah *brute-force* dan *DoS*.

---

## 6. OWASP Top 10 Compliance Matrix (Implementasi NestJS)
| Kategori OWASP | Mitigasi yang Diterapkan |
| :--- | :--- |
| **A01: Broken Access Control** | `JwtAuthGuard` + `RolesGuard` (`@Roles('ADMIN', 'STAFF')`) & Strict CORS (`CORS_ORIGIN`). |
| **A03: Injection** | Prisma ORM (*parameterized queries*) + `ValidationPipe({ whitelist: true, forbidNonWhitelisted: true })`. |
| **A04: Insecure Design** | Perhitungan harga/diskon di server & *atomic conditional update* (`stock >= qty`) dalam `$transaction`. |
| **A05: Security Misconfiguration** | `helmet()` untuk HTTP security headers (XSS, Clickjacking, MIME-sniffing). |
| **A07: Auth Failures** | JWT bertanda tangan `HS256` dengan masa berlaku (*expiration*) pada `POST /api/auth/login`. |
| **A09: Logging & Monitoring** | Pencatatan mutasi stok pada tabel `STOCK_MOVEMENTS` (*append-only*). |



---

## Catatan Implementasi Aktual (Sinkronisasi Kode)
- **Auth & RBAC**: `JwtAuthGuard` (verifikasi HS256 dengan `crypto.timingSafeEqual`) dan `RolesGuard` aktif pada `ProductsController`, `OrdersController`, dan `StockOpnameController`. Password user demo (`admin`, `staff`) di-hash saat startup menggunakan `crypto.scryptSync` + salt.
- **Validasi Input**: Menggunakan `class-validator` + `class-transformer` melalui `ValidationPipe` global (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`).
- **Status Fitur Keamanan Lanjutan**: Refresh token `HttpOnly` cookie, sanitasi HTML untuk deskripsi produk, dan upload file S3/MinIO (saat ini hanya URL string) tercatat sebagai pengembangan lanjutan.
- **Upload Gambar Produk**: `POST /api/products/upload` memvalidasi MIME type (`image/jpeg`, `image/png`, `image/webp`, `image/gif`), batas ukuran file 5MB, dan rename file menggunakan `crypto.randomUUID()`.
