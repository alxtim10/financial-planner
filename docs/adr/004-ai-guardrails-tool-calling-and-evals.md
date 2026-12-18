# ADR-004: AI Guardrails, Deterministic Tool Calling, dan Offline Eval Harness

- **Status:** Diterima
- **Tanggal:** 2026-12-18

## Konteks
Mengirim prompt langsung ke LLM dengan injeksi teks biasa memiliki tiga risiko rekayasa: (1) model menghitung angka simulasi *"what-if"* secara manual sehingga meleset, (2) kebocoran rekomendasi ticker/merek atau halusinasi nominal di *structured output*, serta (3) kurangnya visibilitas atas latensi, konsumsi token, dan tingkat kepatuhan guardrail.

## Keputusan
1. **Deterministic Tool Calling (`/api/chat` + `lib/ai/tools.ts`):** Mendaftarkan deklarasi fungsi Gemini (`simulate_investment_goal`, `simulate_budget_plan`, `evaluate_emergency_fund`) yang dieksekusi oleh mesin hitung murni Tabungin.
2. **Programmatic Verifier & 1× Self-Correction (`lib/ai/actionPlan.ts` + `/api/ai/action-plan`):** Memvalidasi teks hasil terhadap daftar ticker/merek terlarang, klaim jaminan keuntungan, dan kesesuaian angka Rupiah/persen terhadap `grounding`; jika gagal, memicu maksimal 1× *repair pass*.
3. **Observability & Offline Evals (`lib/ai/telemetry.ts`, `evals/`, `/admin/analytics`):** Mencatat event `ai_trace` secara *fire-and-forget* tanpa migrasi DB baru, menampilkannya di dashboard admin, serta memverifikasi aturan dan kasus *adversarial* melalui `npm run eval:offline` di CI.

## Konsekuensi
- **Positif:** Halusinasi angka dan pelanggaran kebijakan terdeteksi secara programatis sebelum menyentuh UI, serta metrik P50/P95 dan biaya token terpantau di produksi.
- **Negatif:** Ketika *repair pass* terpicu, latensi satu permintaan Action Plan bertambah 1 kali panggilan model.
