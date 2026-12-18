# Financial Planner

Aplikasi web perencanaan keuangan personal yang terstruktur (Next.js App Router). Pengguna dibimbing dari kondisi keuangan mereka menuju rekomendasi alokasi investasi dan rencana anggaran yang konkret. Chatbot AI (Gemini) hadir sebagai fitur pelengkap berupa panel drawer di semua halaman.

> **Pusat dokumentasi terpadu:** Lihat [`docs/README.md`](./docs/README.md) ([Produk & Alur](./docs/01-produk-dan-alur.md) · [Arsitektur & API](./docs/02-arsitektur-dan-api.md) · [Mesin Perhitungan & AI](./docs/03-mesin-perhitungan.md) · [Sistem Desain UI](./docs/04-sistem-desain-ui.md)). Rincian historis dan catatan arah produk juga tersedia di [`dokumentasi.md`](./dokumentasi.md), sedangkan `PRD.md`, `DESIGN.md`, `REQUIREMENTS.md`, dan `TASKS.md` adalah arsip chatbot fase PoC.

## Fitur

- **Login (auth demo)** — username + password. Password di-hash (scrypt), session via JWT di cookie HTTP-only. Semua data ter-isolasi per pengguna (`userId` diambil dari session). Akun dibuat lewat seed (default `demo` / `demo1234`); belum ada registrasi mandiri.
- **Profil Finansial** — gate wajib: pemasukan bulanan, pengeluaran bulanan, dan tabungan saat ini. Tanpa profil ini, cakupan Investasi & Planner terkunci.
- **Multi-Tujuan (Goals)** — kelola beberapa tujuan keuangan sekaligus (nama opsional + nominal target + jangka waktu **dalam bulan**) dari dashboard, lalu pilih satu, beberapa, atau semuanya di Investasi & Planner (agregasi opsi A).
- **Cakupan Investasi** — dari tujuan + profil risiko (survei singkat) → rekomendasi alokasi berbasis aturan (matriks Horizon × Profil Risiko) + kontribusi bulanan (Future Value of Annuity). Angka bersifat deterministik, bukan hasil LLM.
- **Cakupan Planner (goal-driven)** — masukkan pemasukan + tujuan + jangka waktu → sistem menghitung berapa yang harus ditabung tiap bulan, lalu memecah kebutuhan/keinginan; persentase adalah **output**, bukan input. Ada peringatan kelayakan (feasibility) saat target terlalu berat.
- **AI Action Plan (structured output)** — dari hasil Planner, pengguna dapat meminta langkah 30/90/365 hari. Server menghitung ulang angka melalui calculation engine; Gemini hanya menyusun narasi JSON terstruktur yang divalidasi runtime, lengkap dengan grounding facts dan disclaimer.
- **Chatbot pelengkap** — konsultasi naratif berbasis Gemini (streaming) via drawer geser dari kanan, tersedia di semua halaman. Wajib login + dibatasi kuota harian per pengguna (`CHAT_DAILY_LIMIT`, default 30) → `429` bila habis.
- **Analitik funnel** — event `profile_completed` / `goal_set` / `recommendation_generated` / `budget_computed` / `consultant_contact_clicked` / `chat_opened` / `upgrade_clicked` dicatat per pengguna (server-side di route + klien via `POST /api/events`) untuk mengukur konversi. Dashboard pemilik produk di `/admin/analytics` (agregasi lintas pengguna; gate `ADMIN_USERNAME`).
- **Entitlement free/pro** — `User.plan` (`free`/`pro`). Pro membuka kuota chat lebih besar (`CHAT_DAILY_LIMIT_PRO`) & proyeksi investasi detail per instrumen. Halaman `/upgrade` menampilkan tier harga ilustratif (uji minat) + tombol upgrade (demo: `POST /api/billing/upgrade` langsung set `pro`, tanpa pembayaran — ganti dengan payment gateway di produksi).
- **Marketplace konsultan & partner placement** — direktori konsultan statis + form "Minta konsultasi" yang menyimpan lead (`POST /api/bookings`, wajib login) dengan opsi menyertakan ringkasan keuangan atas izin; ditambah halaman `/partners` sebagai placement kontekstual yang terpisah tegas dari perhitungan alokasi.

Investasi & Planner **memprefill** daftar tujuan pengguna; pengguna boleh memilih sebagian atau mengubah skenario secara satu kali tanpa mengubah tujuan tersimpan.

## Stack Teknologi

- **Framework:** Next.js 16 (App Router), React 19, TypeScript
- **Styling:** Tailwind CSS v4
- **Database:** Supabase (PostgreSQL ter-host) + Prisma ORM (`prisma`, `@prisma/client`)
- **AI:** `@google/genai` (streaming, runtime Node.js)
- **UI utilitas:** `lucide-react`, `react-markdown`, `remark-gfm`
- **Test runner:** Vitest (logika murni `lib/*`, sebagian dengan property-based testing via `fast-check`)

## Prasyarat

- Node.js 20+ dan npm
- Proyek Supabase (PostgreSQL ter-host) — ambil connection string dari dashboard
- API key Google Gemini ([Google AI Studio](https://aistudio.google.com/))

## Setup

1. **Install dependencies**
   ```bash
   npm install
   ```

2. **Konfigurasi environment**

   Salin `.env.example` menjadi `.env.local`, lalu isi nilainya:
   ```bash
   cp .env.example .env.local
   ```
   - `GEMINI_API_KEY` — key dari Google AI Studio (jangan pakai prefix `NEXT_PUBLIC_`).
   - `GEMINI_MODEL` — opsional, default `gemini-flash-lite-latest` (alternatif `gemini-flash-latest`).
   - `AUTH_SECRET` — **wajib** (min. 16 karakter acak) untuk menandatangani JWT session auth. Buat dengan `openssl rand -hex 32`.
   - `SEED_USERNAME` / `SEED_PASSWORD` — opsional, kredensial akun demo yang dibuat `npm run db:seed` (default `demo` / `demo1234`).
   - `CHAT_DAILY_LIMIT` — opsional, batas pesan chat AI per pengguna per hari (default `30`).
   - `ADMIN_USERNAME` — opsional, username yang boleh akses dashboard analitik `/admin/analytics` (kosong = semua pengguna login dianggap admin saat demo).
   - `CHAT_DAILY_LIMIT_PRO` — opsional, batas pesan chat AI per hari untuk plan Pro (default `500`).
   - `PRO_PRICE_MONTHLY` / `PRO_PRICE_YEARLY_PER_MONTH` — opsional, harga ilustratif Pro di `/upgrade` (default `39000` / `29000`).
   - `DATABASE_URL` — koneksi Supabase **pooled** (PgBouncer, port `6543`, akhiri `?pgbouncer=true&sslmode=require&uselibpqcompat=true`); dipakai runtime aplikasi melalui driver adapter `@prisma/adapter-pg`.
   - `DIRECT_URL` — koneksi Supabase **langsung** (port `5432`); dipakai Prisma untuk migrasi.

   Ambil kedua string koneksi dari Supabase Dashboard → **Project Settings → Database → Connection string**.

3. **Siapkan database**

   Database sudah tersedia di Supabase, jadi cukup terapkan migrasi Prisma (membuat tabel):
   ```bash
   npx prisma migrate deploy
   ```
   Untuk pengembangan lokal (membuat migrasi baru saat skema berubah), gunakan `npx prisma migrate dev`.
   Prisma CLI tidak selalu memuat `.env.local` otomatis; bila perlu, sisipkan URL inline:
   ```bash
   DATABASE_URL="<pooled-url>" DIRECT_URL="<direct-url>" npx prisma migrate deploy
   ```

   > **Catatan macOS + Supabase (TLS).** Pooler Supabase hanya menerima **TLS 1.3**, sedangkan engine native Prisma di macOS memakai Apple Secure Transport yang berhenti di TLS 1.2. Karena itu **runtime** memakai driver adapter `@prisma/adapter-pg` (`pg` → OpenSSL Node, mendukung TLS 1.3); lihat `lib/db.ts`. *Schema/migration engine* Prisma tetap memakai Apple Secure Transport sehingga `prisma migrate deploy/dev` bisa gagal dengan `P1011: Error opening a TLS connection`. Bila ini terjadi, terapkan skema lewat `psql` (yang memakai OpenSSL) sebagai fallback:
   > ```bash
   > # generate SQL skema penuh (offline, tanpa koneksi DB)
   > npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > schema.sql
   > # terapkan via psql (mendukung TLS 1.3)
   > psql "<direct-url>?sslmode=require" -f schema.sql
   > ```

4. **Buat akun demo (seed)**

   Auth tidak punya registrasi mandiri — akun dibuat lewat seed:
   ```bash
   npm run db:seed
   ```
   Membuat akun **`demo` / `demo1234`** (atau sesuai `SEED_USERNAME`/`SEED_PASSWORD`) dan mengadopsi baris data lama (`userId = null`) ke akun tersebut. Idempoten — aman dijalankan ulang. Login di `/login`.

## Menjalankan

```bash
npm run dev      # server pengembangan (http://localhost:3000)
npm run build    # build produksi
npm run start    # jalankan hasil build produksi
npm test         # jalankan test (vitest)
npm run lint     # lint
```

> Setelah menjalankan migrasi Prisma baru, **restart** server `npm run dev` agar Prisma Client yang diregenerasi termuat.

## Struktur Proyek

```text
app/
  api/            # route: auth, profile, goal, recommendation, budget, chat, ai/action-plan, events, billing/upgrade, bookings
  login/          # halaman login (auth demo)
  upgrade/        # halaman upgrade ke Pro (demo, tanpa pembayaran)
  admin/analytics/ # dashboard funnel (pemilik produk; gate admin)
  investment/     # cakupan Investasi (goal > survei > rekomendasi)
  planner/        # cakupan Planner (goal-driven)
  profile/        # form profil finansial
  page.tsx        # dashboard (kartu Tujuan Aktif + navigasi + logout)
  layout.tsx      # root layout + ChatDrawer
components/
  auth/           # LoginForm, LogoutButton
  billing/        # UpgradeButton, PricingCards
  consultant/     # ConsultantCard, ContactButton, BookingRequest
  goal/           # ActiveGoalCard, GoalEditor
  investment/     # GoalForm, RiskSurvey, RecommendationCard, InvestmentWizard
  planner/        # BudgetForm, BudgetResultCard, PlannerWizard, AiActionPlanCard
  Chat*.tsx       # drawer + interface chatbot
lib/
  db.ts           # Prisma singleton
  auth/           # password (scrypt), jwt (HS256), session (cookie helpers)
  analytics/      # events (nama kanonik), track (server), client (klien), funnel (agregasi)
  billing/        # plan (entitlement free/pro), pricing (tier harga uji minat)
  ai/             # Financial Twin + grounding/schema/parser AI Action Plan
  chat/           # usage (rate limit harian chat dan AI Action Plan, per plan)
  goal.ts         # getActiveGoal(userId)
  profileGate.ts  # getLatestProfile(userId)
  investment/     # allocation, projection, riskScoring (pure functions)
  planner/        # goalBudget (aktif); presets/budget/savingsProjection (dipensiunkan)
  format/         # rupiahInput
prisma/           # schema + migrations
```

## Dokumentasi

| Dokumen | Isi |
|---|---|
| [`dokumentasi.md`](./dokumentasi.md) | Arah produk keseluruhan (otoritatif). |
| [`CARA-HITUNG.md`](./CARA-HITUNG.md) | Penjelasan ramah-awam untuk perhitungan (dana darurat, anggaran, trade-off, investasi). |
| [`RUMUS.md`](./RUMUS.md) | Kumpulan rumus perhitungan seluruh modul (`lib/*`) + validasi API (versi teknis). |
| `.kiro/specs/financial-planner/` | Spesifikasi formal cakupan Investasi (requirements, design, tasks). |
| `.kiro/specs/budget-planner/` | Spesifikasi formal cakupan Planner. |
| `.kiro/specs/active-goal/` | Spesifikasi formal Tujuan Aktif tersentralisasi. |
| `.kiro/specs/ai-action-plan/` | Spesifikasi AI Action Plan (grounding deterministik, structured output, guardrail, UI). |
| `PRD.md`, `DESIGN.md`, `REQUIREMENTS.md`, `TASKS.md` | Fitur chatbot pelengkap (fase PoC). |

## Catatan

- Rekomendasi angka (alokasi & kontribusi) bersifat **rule-based dan deterministik**, bukan hasil LLM. Chatbot AI hanya untuk konsultasi naratif.
- Auth demo (username + password, JWT cookie) sudah aktif: data ter-isolasi per `userId` (diambil dari session). Belum ada registrasi mandiri/reset password/rate limiting — akun dibuat lewat seed.
- Aplikasi ini bersifat edukatif dan bukan nasihat keuangan profesional.
