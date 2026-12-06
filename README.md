# Lameira Adventure — Outdoor Gear Rental & Expedition Platform

Platform web penyewaan & penjualan perlengkapan gunung terintegrasi WhatsApp (`+62 858-0283-5372`), pemindai cuaca ketinggian gunung (`m ASL`), penyusun rencana logistik pendakian (*Trip Planner*), serta Panel Admin & *Media Studio* (auto-crop foto katalog `4:3` `800×600 px` `.webp`).

## Stack & Arsitektur

- **Frontend (`client/`):** React 19 + TypeScript + Vite + Tailwind CSS v4 (*Utilitarian Outdoor Design — Earth & Alpine*, `Plus Jakarta Sans` + `JetBrains Mono`, dwibahasa `ID/EN`).
- **Backend (`server/`):** Node.js + Express 5 + TypeScript + `sharp` (pemrosesan gambar `800×600` `.webp`) + `multer` + `zod` + `jsonwebtoken` + `bcryptjs`.
- **Database:** PostgreSQL penuh melalui `pg` (jika `DATABASE_URL` diisi) dengan fallback otomatis ke embedded PostgreSQL (`@electric-sql/pglite` di `server/.data/pglite`) sehingga proyek langsung berjalan tanpa instalasi server database terpisah.

## Menjalankan Proyek

```bash
# 1. Jalankan API server (port 4000) & Vite client (port 5173) secara bersamaan
npm run dev

# Opsional: reset ulang skema & seed data contoh (jalankan saat server tidak aktif)
npm run db:setup -- --reset

# Typecheck & Production Build
npm run typecheck
npm run build
npm start
```

- **Aplikasi Web (Dev):** `http://localhost:5173`
- **REST API Server:** `http://localhost:4000/api`
- **Akun Demo Admin Basecamp:** `admin@lameiraadventure.com` (atau WA `6285802835372`) / kata sandi `admin12345`

## Deploy Gratis untuk Demo Kuliah

Blueprint `render.yaml` menyiapkan satu Render Web Service gratis yang menjalankan frontend dan API dalam satu service. Gunakan PostgreSQL eksternal dari Neon Free untuk menjaga data tetap tersimpan.

1. Upload project ke repository GitHub.
2. Buat database PostgreSQL Free di Neon, lalu salin connection string `DATABASE_URL`.
3. Di Render pilih **New → Blueprint**, pilih repository, lalu gunakan `render.yaml`.
4. Isi `DATABASE_URL`, `CORS_ORIGIN`, `PUBLIC_BASE_URL`, `ADMIN_EMAIL`, dan `ADMIN_PASSWORD` di Environment.
5. Untuk `CORS_ORIGIN` dan `PUBLIC_BASE_URL`, gunakan URL Render yang dibuat, misalnya `https://nama-service.onrender.com`.
6. Deploy dan buka URL Render tersebut.

Render Free dapat tidur setelah tidak ada traffic selama 15 menit dan filesystem-nya sementara. Karena itu PGlite lokal dan foto hasil upload admin tidak cocok untuk data permanen di hosting gratis. Foto seed yang sudah ada di repository tetap tersedia; foto upload baru perlu storage cloud atau persistent disk jika ingin dipertahankan.

Sebelum deploy publik, gunakan secret dan password admin baru. Jangan gunakan akun demo yang tertulis di bagian menjalankan proyek.

## Deploy Vercel + Neon Tanpa Server Lokal

Konfigurasi Vercel dipisah menjadi dua project karena frontend dan backend memakai root directory berbeda:

1. Buat project Vercel pertama dari repository yang sama dengan **Root Directory** `server`. Vercel mendeteksi Express dari `src/index.ts` dan memakai `server/vercel.json`.
2. Buat Blob store **Public** dari menu Storage project backend agar upload foto katalog tetap berfungsi. Vercel akan menyediakan `BLOB_STORE_ID` dan kredensial runtime; bila memilih token manual, tambahkan `BLOB_READ_WRITE_TOKEN`.
3. Isi environment backend: `NODE_ENV=production`, `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `CORS_ORIGIN`, dan `PUBLIC_BASE_URL`.
4. Salin URL backend Vercel, misalnya `https://lameira-api.vercel.app`.
5. Buat project Vercel kedua dari repository yang sama dengan **Root Directory** `client`.
6. Isi `VITE_API_BASE_URL=https://lameira-api.vercel.app`, lalu deploy frontend.
7. Setelah mendapatkan URL frontend, ubah `CORS_ORIGIN` pada project backend menjadi URL frontend, lalu lakukan redeploy backend.

Backend memakai Neon melalui `DATABASE_URL`. Aset katalog seed disalin ke `server/public` agar dapat disajikan Vercel. Foto baru dari Media Studio disimpan ke Vercel Blob jika Blob store sudah dihubungkan; tanpa konfigurasi Blob, upload akan ditolak dengan pesan yang jelas agar foto tidak hilang saat function diganti.

## Struktur Domain Modular

```text
server/src/
  config/storeConfig.ts    # Konfigurasi storeName, nomor WA 6285802835372, batas upload & direktori media
  interface/index.ts       # Kontrak pusat seluruh interface & type (dibagi bersama client)
  db/                      # Skema PostgreSQL (8 tabel PRD), koneksi pg/PGlite & seed data + foto produk
  gear/                    # gearRegistry.ts (validasi & cache kategori) & gearApi.ts (stok tanggal & CRUD)
  media/                   # mediaApi.ts (Sharp 800x600 4:3 WebP q82, sampul utama, urutan & hapus fisik)
  rental/                  # rentalApi.ts (durasi per 24 jam, kode LMR-YYYYMMDD-XXX, pesan WA & jaminan ID)
  weather/                 # weatherApi.ts (Open-Meteo ASL + kalkulasi Real-Feel & Risiko Baju Basah)
  auth/                    # Registrasi, login email/WA & middleware JWT role admin
  content/                 # Referensi gunung, jadwal Open Trip & FAQ dwibahasa

client/src/
  config/storeConfig.ts    # Konfigurasi storeName, fallbackGearImage & konstanta media di sisi klien
  interface/index.ts       # Re-export kontrak tipe domain & tipe UI
  gear/ media/ rental/ weather/ auth/ content/ i18n/
  components/              # Navbar, Footer, DateWindowBar, GearCard, GearDetailModal, CartDrawer, WeatherScannerPanel, Admin
  pages/                   # HomePage, CatalogPage, WeatherPage, TripPlannerPage, TripsPage, BlogPage, AuthPage, AccountPage, AdminPage
```
