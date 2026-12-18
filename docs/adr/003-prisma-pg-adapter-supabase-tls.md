# ADR-003: Penggunaan Driver Adapter `@prisma/adapter-pg` untuk Supabase TLS 1.3

- **Status:** Diterima
- **Tanggal:** 2026-12-18

## Konteks
Database produksi dan staging di-host di Supabase PostgreSQL dengan Transaction Pooler (`PgBouncer`, port `6543`) yang menegosiasikan **TLS 1.3**. Pada lingkungan pengembangan macOS, engine query/migrasi native Prisma memakai Apple Secure Transport yang dapat gagal dengan `P1011: Error opening a TLS connection`.

## Keputusan
Runtime aplikasi (`lib/db.ts` dan `prisma/seed.ts`) menggunakan Prisma driver adapter `@prisma/adapter-pg` di atas `pg` (memakai OpenSSL Node.js dengan dukungan TLS 1.3 penuh), sambil mempertahankan `DIRECT_URL` (port `5432`) dan fallback `prisma migrate diff` + `psql` untuk penerapan migrasi dari macOS.

## Konsekuensi
- **Positif:** Koneksi runtime pooled di macOS dan Linux stabil tanpa error negosiasi TLS.
- **Negatif:** `next.config.ts` wajib menandai `["@prisma/adapter-pg", "pg"]` pada `serverExternalPackages`.
