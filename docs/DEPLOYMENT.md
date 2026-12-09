# Deployment & Operations Guide

Panduan untuk men-deploy aplikasi **Mini-POS & Inventory (NestJS + Nuxt.js + PostgreSQL)** ke environment *staging* atau *production*.

---

## 1. Environment Variables

### Backend (`backend/.env`)
```env
NODE_ENV=production
PORT=3001
DATABASE_URL="postgresql://user:password@localhost:5432/minipos_db?schema=public"
CORS_ORIGIN="https://app.domainanda.com"
```

### Frontend (`frontend/.env`)
```env
NUXT_PUBLIC_API_BASE="https://api.domainanda.com"
```

---

## 2. Database Migration (Production)
Sebelum menjalankan aplikasi backend versi baru, jalankan migrasi Prisma:
```bash
cd backend
npx prisma generate
npx prisma migrate deploy
```
> [!IMPORTANT]
> Di *production*, selalu gunakan PostgreSQL (ubah `provider = "postgresql"` di `prisma/schema.prisma`) dan **jangan** gunakan `prisma db push` agar riwayat migrasi tercatat aman.

---

## 3. Build & Run

### Backend (NestJS)
```bash
cd backend
npm ci --omit=dev
npm run build
node dist/main.js
```
*(Disarankan menggunakan **PM2** atau **Docker** agar proses otomatis restart jika terjadi crash).*

### Frontend (Nuxt.js)
```bash
cd frontend
npm ci
npm run build
node .output/server/index.mjs
```

---

## 4. Production Checklist
- [ ] **HTTPS / SSL**: Gunakan Nginx atau Caddy sebagai *reverse proxy* dengan sertifikat SSL (Let's Encrypt / Cloudflare).
- [ ] **CORS**: Pastikan `app.enableCors({ origin: process.env.CORS_ORIGIN })` hanya mengizinkan domain frontend resmi.
- [ ] **Database Backup**: Jadwalkan `pg_dump` harian otomatis ke Object Storage (S3/R2).
- [ ] **Health Check**: Pantau endpoint `GET /` atau `GET /api/products?limit=1` untuk memastikan service aktif.
