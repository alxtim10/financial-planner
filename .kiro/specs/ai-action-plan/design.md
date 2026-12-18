# Design Document — AI Action Plan

## Overview

Fitur menambahkan lapisan penjelasan AI di atas Planner tanpa memindahkan matematika ke LLM. Browser mengirim input skenario terakhir. Endpoint memvalidasi input, mengambil tabungan dari profil user, menghitung ulang `GoalBudgetResult`, membangun fakta grounding, meminta Gemini menghasilkan JSON terstruktur, lalu memvalidasi respons sebelum dikirim ke UI.

```mermaid
sequenceDiagram
    participant U as Pengguna
    participant UI as AiActionPlanCard
    participant API as POST /api/ai/action-plan
    participant Calc as computeGoalBudget
    participant G as Gemini

    U->>UI: Klik Buat action plan
    UI->>API: income, expense, target, horizon
    API->>API: auth + quota + validasi
    API->>Calc: hitung ulang dengan savings dari profil
    Calc-->>API: hasil deterministik
    API->>G: grounding facts + JSON Schema
    G-->>API: JSON terstruktur
    API->>API: parse + runtime validation
    API-->>UI: plan + grounding
    UI-->>U: langkah 30/90/365 hari
```

## Architecture

### Domain types — `types/aiActionPlan.ts`

- `AiActionPlanInput`: empat input skenario dari Planner.
- `ActionPlanGrounding`: fakta numerik hasil server.
- `ActionPlanItem`: timeframe, priority, action, reason.
- `AiActionPlan`: summary, primaryFocus, actions, risks, assumptions.
- `AiActionPlanResponse`: plan + grounding.

### Pure module — `lib/ai/actionPlan.ts`

Menyediakan:
- `validateActionPlanInput(value)` untuk trust boundary.
- `buildActionPlanGrounding(input, currentSavings)` yang memanggil `computeGoalBudget` dan mengubah hasil menjadi fakta kanonik.
- `buildActionPlanPrompt(grounding)` yang menyerialisasi fakta dan guardrail.
- `parseActionPlan(raw)` untuk JSON parse + validasi runtime.
- `ACTION_PLAN_JSON_SCHEMA` untuk structured output Gemini.

Validator memakai kode lokal agar tidak menambah dependency. Batas string:
- summary/primaryFocus: 1–600 karakter.
- action/reason: 1–400 karakter.
- risk/assumption: 1–300 karakter.

### API — `app/api/ai/action-plan/route.ts`

Urutan:
1. Guard konfigurasi Gemini.
2. Guard session.
3. Ambil plan user dan cek `ChatUsage`.
4. Parse + validasi body.
5. Ambil profil user; `currentSavings` hanya dari server.
6. Bangun grounding deterministik.
7. Panggil `generateContent` dengan temperature rendah dan JSON Schema.
8. Parse serta validasi output.
9. Increment quota, catat analytics, respons `{ plan, grounding }`.

Endpoint tidak menyimpan action plan. Error model/parse menjadi `502`; input menjadi `400`; quota menjadi `429`.

### UI — `components/planner/AiActionPlanCard.tsx`

Client component menerima `AiActionPlanInput`. State: `idle | loading | success | error`. Request hanya terjadi setelah klik. Result menampilkan summary, primary focus, action berdasarkan timeframe, risks, assumptions, dan disclaimer.

`PlannerWizard` merender kartu setelah `BudgetResultCard` memakai `lastSubmittedValues`. Saat restart atau submit baru, component di-unmount sehingga result AI lama hilang.

## Security and Safety

- Identitas hanya dari cookie session.
- Tabungan tidak diterima dari klien.
- Structured schema mengurangi output tak terduga, tetapi runtime validator tetap wajib.
- Prompt melarang produk/ticker, return, nominal baru, dan janji hasil.
- UI memosisikan hasil sebagai edukasi, bukan nasihat tersertifikasi.
- Log tidak mencetak prompt, grounding, atau respons model lengkap.

## Testing

Unit test pure module:
- input valid/invalid;
- grounding identik dengan `computeGoalBudget`;
- prompt memuat fakta dan larangan menghitung;
- parse output valid;
- malformed JSON, enum, array count, empty/oversized string ditolak.

Validation akhir: `npm test`, lint pada file yang berubah, dan `npm run build`. Error lint baseline lama di luar scope dicatat terpisah bila masih ada.
