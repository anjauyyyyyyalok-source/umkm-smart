# UMKM SMART — Digital Business Management

Platform SaaS full-stack modern untuk membantu UMKM Indonesia mengelola bisnis sehari-hari secara terintegrasi: kasir (POS), produk & variasi, inventaris, supplier, pesanan custom, pelanggan (CRM), keuangan berbasis HPP aktual, laporan bisnis, katalog digital publik, dan dukungan offline PWA.

## Arsitektur & Teknologi

- **Frontend**: Next.js 14 (App Router), React 18, TypeScript (strict), Tailwind CSS, Lucide Icons, Recharts.
- **Backend**: Next.js Route Handlers (`src/app/api/**`) dengan validasi Zod di server.
- **Database**: PostgreSQL + Prisma ORM (`prisma/schema.prisma`) — **24 tabel relasional** multi-tenant terisolasi per `businessId`.
- **Autentikasi & Keamanan**: `bcryptjs` password hashing (cost 12), sesi opaque ter-hash SHA-256 di database (`HttpOnly`, `SameSite=Lax`, `Secure` di produksi), RBAC (`OWNER`, `ADMIN`, `KASIR`, `STAFF`), `AuditLog`, header keamanan HTTP.
- **Offline PWA**: `public/manifest.json`, `public/sw.js` (Service Worker caching), dan `src/lib/offline-queue.ts` (antrian transaksi offline dengan idempotency key `clientTxnId` agar tidak ada transaksi ganda saat sinkronisasi).

## Daftar Halaman

| Route | Fungsi |
| --- | --- |
| `/` | Landing page UMKM SMART |
| `/login` & `/register` | Masuk & registrasi bisnis baru (pilih kategori UMKM) |
| `/dashboard` | KPI harian, laba bersih aktual, grafik omzet/laba, produk terlaris, stok menipis |
| `/pos` | Kasir (POS), pencarian/barcode, keranjang, diskon, voucher, metode bayar/DP, offline queue, cetak struk PDF |
| `/products` | CRUD produk, SKU, barcode, harga modal/jual, margin otomatis, batas stok minimum |
| `/inventory` | Nilai persediaan, stok masuk/keluar/opname/retur, riwayat pergerakan stok |
| `/orders` | Manajemen pesanan & custom (status pipeline, deadline, DP & sisa, update WhatsApp) |
| `/customers` | CRM pelanggan, tier loyalitas, poin, total belanja, tautan WhatsApp |
| `/finance` | Pemasukan, pengeluaran, HPP, laba kotor vs bersih, utang/piutang |
| `/reports` | Laporan harian/mingguan/bulanan/tahunan + Export CSV/Excel & Cetak PDF |
| `/marketing` | Kode voucher, promo, dan tautan katalog digital |
| `/katalog/[slug]` | Katalog produk publik mobile-friendly dengan CTA pesan via WhatsApp |
| `/settings` | Profil bisnis, kategori UMKM, toggle modul khusus (Kuliner/Fashion/Bucket-Mahar-Dekorasi), tim RBAC |

## Cara Menjalankan di Lokal

1. **Instal dependensi**:
   ```bash
   npm install
   ```

2. **Siapkan environment variables**:
   Salin `.env.example` menjadi `.env`, lalu isi `DATABASE_URL` dan `DIRECT_URL` PostgreSQL Anda (lokal, Supabase, atau Neon) serta `SESSION_SECRET`.

3. **Generate Prisma Client & jalankan migrasi database**:
   ```bash
   npm run db:generate
   npm run db:validate
   npx prisma migrate dev --name init_umkm_smart
   ```
   > Untuk lingkungan produksi (Vercel/CI), gunakan `npm run db:migrate:deploy` — jangan gunakan `prisma db push`.

4. **(Opsional) Seed akun demo lokal**:
   ```bash
   SEED_OWNER_EMAIL="owner@contoh.com" SEED_OWNER_PASSWORD="PasswordKuat123!" npm run db:seed
   ```

5. **Jalankan server pengembangan**:
   ```bash
   npm run dev
   ```
   Buka `http://localhost:3000`.

## Checklist Verifikasi Sebelum Produksi

```bash
npm run db:validate
npm run typecheck
npm run lint
npm run build
```

## Integrasi Eksternal (Opsional)

- **Cloudinary (Upload Foto Produk)**: Isi `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, dan `CLOUDINARY_API_SECRET` di `.env` / Vercel Environment Variables. Jangan menyimpan credential di kode frontend.
- **WhatsApp Cloud API**: Saat ini tombol WhatsApp menggunakan deep link `https://wa.me/...` yang langsung siap dipakai tanpa biaya API. Jika ingin otomatisasi API, isi `WHATSAPP_API_TOKEN` dan `WHATSAPP_PHONE_NUMBER_ID` di server.

## Deploy ke Vercel

1. Push repositori ini ke GitHub.
2. Import repositori di Vercel.
3. Atur Environment Variables: `DATABASE_URL`, `DIRECT_URL`, `NEXT_PUBLIC_APP_URL`, `SESSION_SECRET`.
4. Build command otomatis menjalankan `prisma generate && next build`.
5. Jalankan `npx prisma migrate deploy` ke database produksi.
