# 02 — Arsitektur & Kontrak API

## 1. Arsitektur Sistem

Aplikasi dibangun dengan pendekatan monolitik terstruktur di **Next.js App Router** yang memisahkan lapisan presentasi, lapisan API (validasi & persistensi), serta lapisan logika murni (*pure functions*):

```mermaid
flowchart TD
    UI["Lapisan Antarmuka (app/* + components/*)"] --> API["Lapisan Layanan (app/api/* - Runtime Node.js)"]
    API --> Auth["Auth & Session (lib/auth/* - JWT HS256)"]
    API --> Logic["Logika Murni (lib/investment, lib/planner, lib/financial)"]
    API --> AI["Lapisan AI (lib/ai/* -> Google Gemini API)"]
    API --> DB["Prisma Client + @prisma/adapter-pg -> Supabase PostgreSQL"]
    UI --> Gate["Server Guards (getCurrentUserId, ProfileGate, isAdmin)"]
    Gate --> DB
```

### Prinsip Pemisahan Kode
- **Pure functions (`lib/investment/*`, `lib/planner/*`, `lib/financial/*`)**: tidak mengimpor Prisma, React, `fetch`, atau variabel lingkungan; hanya mengimpor tipe dari `types/*`.
- **Server guards**: seluruh endpoint data mengambil `userId` dari cookie sesi (`getCurrentUserId()`), bukan dari body permintaan.
- **Fire-and-forget analytics**: pencatatan event funnel tidak boleh menggagalkan alur bisnis utama pengguna.

---

## 2. Stack Teknologi

| Lapisan | Teknologi |
|---|---|
| Framework & Runtime | Next.js `16.3.5` (App Router), React `19.2.8`, TypeScript `5` |
| Styling | Tailwind CSS `4`, `@tailwindcss/postcss` |
| Basis Data & ORM | PostgreSQL (Supabase) + Prisma `6.19.3` dengan driver adapter `@prisma/adapter-pg` (`pg`) |
| Kecerdasan Buatan | `@google/genai` (`gemini-flash-lite-latest` default, streaming & structured JSON output) |
| Utilitas UI | `lucide-react`, `react-markdown`, `remark-gfm` |
| Pengujian & Kualitas | Vitest `4.1.11` (project `node` & `ui`/`jsdom`), `@testing-library/react`, `user-event`, `jest-dom`, `fast-check`, ESLint `9` |

---

## 3. Struktur Direktori Utama

```text
app/
  page.tsx                    # Dashboard (Ringkasan Keuangan)
  login/page.tsx              # Halaman masuk (demo)
  profile/page.tsx            # Profil Finansial + Dana Darurat
  investment/page.tsx         # Wizard Investasi (dilindungi ProfileGate)
  planner/page.tsx            # Wizard Anggaran (dilindungi ProfileGate)
  consultants/page.tsx        # Direktori konsultan (statis)
  partners/page.tsx           # Placement partner kontekstual
  upgrade/page.tsx            # Paket Free vs Pro & uji harga
  admin/analytics/page.tsx    # Dashboard analitik funnel (admin)
  api/**                      # 11 endpoint API Next.js (runtime Node.js)
components/
  ui/                         # WorkspaceShell, PageShell, PageHeader, SectionSurface, StatusNotice
  auth/, billing/, consultant/, goal/, investment/, partner/, planner/, profile/
  ChatDrawer.tsx, ChatInterface.tsx, HomeChatBar.tsx, MessageBubble.tsx, PageBackNav.tsx
lib/
  ai/                         # financialContext.ts (Financial Twin), actionPlan.ts
  analytics/                  # events.ts, track.ts, client.ts, funnel.ts
  auth/                       # password.ts (scrypt), jwt.ts (HS256), session.ts
  billing/                    # plan.ts, pricing.ts
  chat/                       # openChat.ts, usage.ts
  financial/                  # emergencyFund.ts
  format/                     # rupiahInput.ts
  investment/                 # allocation.ts, projection.ts, riskScoring.ts, multiGoal.ts
  planner/                    # goalBudget.ts, tradeoffs.ts (+ modul legacy presets/budget/savingsProjection)
  consultants.ts, partners.ts, db.ts, goal.ts, profileGate.ts, prompt.ts
types/                        # finance.ts, planner.ts, chat.ts, aiActionPlan.ts, usp.ts, consultant.ts
prisma/                       # schema.prisma, migrations/, seed.ts
docs/                         # Dokumentasi terpadu
```

---

## 4. Skema Basis Data (9 Model Prisma)

Didefinisikan di `prisma/schema.prisma`. Seluruh entitas data pengguna menyertakan `userId` dan selalu disaring `where: { userId }` saat runtime:

| Model | Field Inti | Peran & Catatan |
|---|---|---|
| `User` | `id`, `username` (unik), `passwordHash`, `plan` (`"free"` \| `"pro"`) | Akun pengguna dan status entitlement |
| `FinancialProfile` | `userId?`, `income`, `expense`, `currentSavings` | Profil keuangan dasar; menjadi gate untuk Investasi & Planner |
| `Goal` | `userId?`, `name?`, `targetAmount`, `horizonMonths` | Daftar tujuan keuangan pengguna (satuan bulan) |
| `RiskAssessment` | `userId?`, `answers` (`Int[]`), `score`, `profile` | Riwayat skor dan klasifikasi survei risiko |
| `InvestmentRecommendation` | `userId?`, `goalId?`, `riskProfile`, `composition` (`Json`), `annualReturn`, `monthlyContribution` | Riwayat hasil rekomendasi investasi |
| `BudgetPlan` | `userId?`, `goalId?`, `presetId`, `baseAmount`, `mode`, `savingsTargetAmount?`, `savingsHorizonMonths?`, `breakdown` (`Json`) | Rencana anggaran *goal-driven* (`presetId="goal"`, `mode="goal"`). Kolom lama (`manualSavingsTarget`, `investmentContribution`, `includeSavings`) dipertahankan demi kompatibilitas migrasi |
| `ChatUsage` | `userId`, `day` (`"YYYY-MM-DD"` UTC), `count` | Kuota harian AI bersama (unique `[userId, day]`) |
| `Booking` | `userId`, `consultantId`, `message?`, `snapshot?` (`Json`), `status` (`requested`/`contacted`/`closed`) | Lead permintaan konsultasi ke konsultan |
| `AnalyticsEvent` | `userId`, `event`, `metadata?` (`Json`) | Catatan event funnel per pengguna (diindeks `[userId, event]` & `[event, createdAt]`) |

---

## 5. Kontrak API Route

Seluruh route berada di `app/api/**/route.ts` dengan `export const runtime = "nodejs"`:

| Endpoint | Metode | Auth | Fungsi & Kontrak Ringkas |
|---|---|---|---|
| `/api/auth/login` | `POST` | Publik | Membuat/mengambil akun demo (`SEED_USERNAME`) dan menyetel cookie HTTP-only JWT `session` (balas `503` jika DB gagal) |
| `/api/auth/logout` | `POST` | Publik | Menghapus cookie sesi |
| `/api/profile` | `GET`, `POST` | Wajib (`401`) | `GET` mengembalikan profil terbaru; `POST` memvalidasi `income > 0`, `expense >= 0`, `currentSavings >= 0`, menyimpan profil baru, dan mencatat `profile_completed` |
| `/api/goal` | `GET`, `POST`, `PATCH`, `DELETE` | Wajib (`401`) | CRUD multi-tujuan milik `userId` (`targetAmount > 0`, `horizonMonths` bulat `> 0`); `GET` mengembalikan `{ goals, goal }`; `POST` mencatat `goal_set` |
| `/api/recommendation` | `POST` | Wajib (`401`) | Menerima `goals` (multi-tujuan) atau `targetAmount`+`horizonMonths` (legacy), `riskAnswers`, dan `selectedInstruments?`; menghitung alokasi, setoran bulanan, serta `projection` (`perInstrument` dikunci untuk Free); mencatat `recommendation_generated` |
| `/api/budget` | `GET`, `POST` | Wajib (`401`) | `GET` mengembalikan konteks profil + `goals[]`; `POST` menghitung `computeGoalBudget`, menambahkan `tradeOffs` bila kelayakan bukan `ok`, menyimpan `BudgetPlan`, dan mencatat `budget_computed` |
| `/api/chat` | `POST` | Wajib (`401`) | Memeriksa kuota harian (`429` jika habis), menyuntikkan konteks Financial Twin, melakukan streaming Gemini, dan menaikkan `ChatUsage` setelah stream mulai |
| `/api/ai/action-plan` | `POST` | Wajib (`401`) | Menghitung ulang `computeGoalBudget` di server (memakai `currentSavings` dari profil), memeriksa kuota `ChatUsage`, memanggil Gemini JSON Schema, memvalidasi via `parseActionPlan` (`502` jika gagal), menaikkan kuota, dan mencatat `ai_action_plan_generated` |
| `/api/events` | `POST` | Wajib (`401`) | Menerima event analitik klien yang valid di `ANALYTICS_EVENTS` (`400` jika tidak valid, `204` jika tercatat) |
| `/api/billing/upgrade` | `POST` | Wajib (`401`) | Stub demo: mencatat `upgrade_clicked` dan menyetel `User.plan = "pro"` |
| `/api/bookings` | `POST` | Wajib (`401`) | Memvalidasi `consultantId` ke `CONSULTANTS`, menyertakan snapshot Financial Twin bila `includeSnapshot: true`, menyimpan `Booking`, mencatat `consultant_booking_requested` |

---

## 6. Analitik Funnel & Entitlement

### 10 Event Kanonik (`lib/analytics/events.ts`)
- **Server-side**: `profile_completed`, `goal_set`, `recommendation_generated`, `budget_computed`, `consultant_booking_requested`, `ai_action_plan_generated`, `upgrade_clicked`.
- **Client-side (`POST /api/events`)**: `consultant_contact_clicked`, `chat_opened`, `partner_placement_clicked`, `upgrade_clicked`.

### Entitlement Free vs Pro (`lib/billing/plan.ts`, `lib/billing/pricing.ts`)
- **Free (default)**: seluruh fitur perencanaan inti gratis, kuota chat/AI harian `CHAT_DAILY_LIMIT` (default `30`), rincian proyeksi `perInstrument` di `/investment` dikunci (`perInstrumentLocked: true`).
- **Pro**: kuota harian `CHAT_DAILY_LIMIT_PRO` (default `500`) dan membuka rincian proyeksi per instrumen. Harga ilustratif di `/upgrade` dapat diatur lewat `PRO_PRICE_MONTHLY` (default `39.000`) dan `PRO_PRICE_YEARLY_PER_MONTH` (default `29.000`).

---

## 7. Setup, Environment, & Pengujian

### Variabel Environment (`.env.local`)
Salin `.env.example` menjadi `.env.local`:
- **Wajib**: `GEMINI_API_KEY`, `AUTH_SECRET` (min. 16 karakter), `DATABASE_URL` (pooled Supabase port `6543` dengan `?pgbouncer=true&sslmode=require&uselibpqcompat=true`), `DIRECT_URL` (direct Supabase port `5432`).
- **Opsional**: `GEMINI_MODEL` (default `gemini-flash-lite-latest`), `SEED_USERNAME` (`demo`), `SEED_PASSWORD` (`demo1234`), `CHAT_DAILY_LIMIT` (`30`), `CHAT_DAILY_LIMIT_PRO` (`500`), `PRO_PRICE_MONTHLY` (`39000`), `PRO_PRICE_YEARLY_PER_MONTH` (`29000`), `ADMIN_USERNAME`.

> **Catatan macOS + Supabase TLS:** Runtime aplikasi memakai driver adapter `@prisma/adapter-pg` (`pg` → OpenSSL TLS 1.3) sehingga aman di macOS. Jika `npx prisma migrate deploy` terkena `P1011` karena engine CLI Prisma di macOS memakai Secure Transport, generate SQL via `npx prisma migrate diff --from-empty --to-schema-datamodel prisma/schema.prisma --script > schema.sql` lalu terapkan menggunakan `psql "<direct-url>?sslmode=require" -f schema.sql`.

### Perintah Pengembangan
```bash
npm install                   # Pasang dependensi + prisma generate
npm run db:seed               # Buat/sinkronkan akun demo (idempoten)
npm run dev                   # Jalankan server pengembangan (http://localhost:3000)
npm test                      # Jalankan Vitest 4 (project node & ui/jsdom)
npm run lint                  # Jalankan ESLint
npx next build --webpack      # Build produksi App Router (alternatif jika Turbopack bermasalah di Node terbaru)
```
