# Implementation Plan — AI Action Plan

- [x] 1. Definisikan kontrak domain dan pure module
  - [x] 1.1 Tambah `types/aiActionPlan.ts`.
  - [x] 1.2 Implementasikan validasi input, grounding deterministik, prompt, JSON Schema, dan parser di `lib/ai/actionPlan.ts`.
  - [x] 1.3 Tambah unit test untuk kontrak, guardrail, dan parser.
  - _Requirements: 1.3–1.5, 2.1–2.5, 3.1–3.6, 6.3–6.4_

- [x] 2. Implementasikan endpoint AI terautentikasi
  - [x] 2.1 Tambah `POST /api/ai/action-plan` dengan auth, quota, profil, Gemini structured output, validasi, dan error handling.
  - [x] 2.2 Tambah event kanonik `ai_action_plan_generated` dan tracking sukses.
  - _Requirements: 1.1–1.5, 3.1–3.6, 4.1–4.6, 6.1–6.2_

- [x] 3. Integrasikan UI Planner
  - [x] 3.1 Buat `AiActionPlanCard` dengan state idle/loading/error/success.
  - [x] 3.2 Render kartu dari `PlannerWizard` memakai input submit terakhir.
  - [x] 3.3 Pastikan restart/submit baru membuang plan lama dan disclaimer selalu terlihat.
  - _Requirements: 4.7, 5.1–5.6_

- [x] 4. Perbarui dokumentasi otoritatif
  - [x] 4.1 Dokumentasikan AI Action Plan di `dokumentasi.md`, `README.md`, dan steering yang relevan.
  - _Requirements: seluruh requirement_

- [x] 5. Checkpoint akhir
  - [x] 5.1 Jalankan `npm test`.
  - [x] 5.2 Jalankan lint pada file yang berubah dan catat baseline lint di luar scope.
    - Semua file yang berubah lulus ESLint. `npm run lint` penuh masih menemukan error baseline lama `react-hooks/set-state-in-effect` di `components/ChatInterface.tsx:208`, yang tidak diubah oleh fitur ini.
  - [x] 5.3 Jalankan `npm run build`.
  - _Requirements: 6.5_
