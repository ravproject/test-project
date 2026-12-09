# Coding Rules & Standards

Dokumen ini berisi aturan wajib penulisan kode (*coding rules*) untuk seluruh developer pada project **Mini-POS & Inventory (NestJS + Nuxt.js)**.

---

## 1. File & Function Size
- **Maksimal 200 Baris per File**: Setiap file kode (`.ts`, `.vue`) **tidak boleh melebihi 200 baris**. Jika melebihi batas, pecah menjadi *sub-component*, *helper*, atau *service* terpisah.
- **Fungsi Pendek & Fokus**: Satu fungsi hanya melakukan satu tugas (*Single Responsibility*). Gunakan *early return* untuk menghindari *nested `if`* yang dalam.

---

## 2. Comments (Komentar Kode)
- **Hanya Jika Diperlukan**: Jangan menulis komentar yang hanya mengulang apa yang sudah jelas dari nama fungsi/variabel.
- **Singkat, Padat, Jelas**: Tulis komentar untuk menjelaskan **mengapa** (misal: alasan *atomic lock* atau *edge case* bisnis), bukan **apa** yang dilakukan kode.

---

## 3. Type Safety & Validation
- **Strict TypeScript**: Hindari penggunaan `any` sebisa mungkin; definisikan `interface` atau `type` yang jelas.
- **Validasi Input**: Setiap endpoint NestJS wajib menggunakan DTO dengan `class-validator`.

---

## 4. Error Handling & Clean Architecture
- **No Silent Failures**: Selalu lempar exception yang spesifik (`BadRequestException`, `NotFoundException`, `ForbiddenException`).
- **Separation of Concerns**:
  - `Controller`: Routing & validasi DTO.
  - `Service`: *Business logic* & transaksi database.
  - `Utils / Composables`: Logika murni yang *reusable* dan mudah di-unit test.


---

## Aturan Git & Branching
- **Wajib Branch Baru**: Setiap kali membuat fitur baru, perbaikan bug, refactoring, atau perubahan lainnya, **wajib membuat branch baru** dari `main` (misalnya `feat/nama-fitur`, `fix/nama-perbaikan`, atau `chore/nama-tugas`).
- **Dilarang Push Langsung ke `main`**: Jangan pernah melakukan commit atau `git push` langsung ke branch `main`. Semua perubahan harus melalui branch terpisah terlebih dahulu sebelum digabungkan ke `main`.


---

## Aturan Sinkronisasi Dokumentasi (Wajib)
- **Sebelum Mulai Coding (Pre-flight)**: Wajib membaca dokumen terkait di `docs/` (`PRD.md`, `ARCHITECTURE.md`, `SCHEMA.md`, `SECURITY.md`, dan `RULE.md`) sebelum menambah fitur atau mengubah kode.
- **Setelah Selesai Coding (Post-flight)**: Sebelum commit/PR, wajib memperbarui dokumen yang terdampak agar tetap 100% selaras dengan kode:
  - Perubahan tabel, kolom, relasi, atau index → update `docs/SCHEMA.md`
  - Perubahan endpoint, modul, atau tech stack → update `docs/ARCHITECTURE.md`
  - Perubahan fitur atau alur bisnis → update `docs/PRD.md`
  - Perubahan autentikasi, RBAC, validasi, atau keamanan → update `docs/SECURITY.md`
- **Minimal Test Coverage 95% (FE & BE)**: Setiap ada penambahan fitur atau perubahan kode, wajib menjalankan pengecekan coverage (`npx vitest run --coverage`) di **Frontend** dan **Backend**, dengan target minimal **95%** sebelum commit/push.
- **Konsistensi UI Berbasis Komponen**: Untuk mewujudkan tampilan yang konsisten, setiap elemen UI yang digunakan berulang (seperti modal, dialog konfirmasi, input form, tombol, tabel, kartu, atau struk) **wajib dibuat per komponen** yang reusable di `frontend/components/` dan menggunakan styling global/utility yang seragam.
- **Indexing Database untuk Kecepatan Pencarian**: Setiap penambahan tabel atau kolom yang sering digunakan untuk pencarian (`search`), filter (`where`), pengurutan (`orderBy`), atau *Foreign Key* wajib ditambahkan `@@index` di `backend/prisma/schema.prisma` agar query tetap cepat.
- **Validasi Input FE & BE (Tanpa Validasi HTML Native)**: Seluruh form di Frontend wajib divalidasi secara eksplisit di JavaScript/TypeScript dengan pesan error yang jelas, dan **dilarang mengandalkan atribut validasi HTML native** (`required`, `min`, `max`, `pattern` bawaan browser; gunakan `novalidate` pada `<form>`). Di Backend, seluruh DTO wajib divalidasi dengan `class-validator` melalui `ValidationPipe` global.
