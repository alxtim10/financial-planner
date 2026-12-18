# Pusat Dokumentasi Tabungin (Financial Planner)

**Tabungin** adalah aplikasi web perencanaan keuangan personal berbahasa Indonesia yang dibangun di atas **Next.js 16 (App Router)**, **React 19**, **Tailwind CSS v4**, dan **Supabase PostgreSQL (Prisma)**. Seluruh angka rekomendasi investasi, anggaran berbasis tujuan, dan evaluasi dana darurat dihitung secara **deterministik** melalui fungsi murni (*pure functions*), sementara **Google Gemini** hadir sebagai asisten naratif pelengkap yang *data-aware* dan terikat pada guardrail.

Dokumentasi di folder `docs/` ini menyatukan gambaran utuh aplikasi dari dokumen perancangan (`docs/bab3-perancangan.md`), dokumentasi produk (`dokumentasi.md`), rumus (`RUMUS.md`, `CARA-HITUNG.md`), serta seluruh spesifikasi fitur di `.kiro/specs/*` sesuai kondisi kode terkini.

---

## Peta Dokumentasi Utama

| Dokumen | Cakupan | Cocok Dibaca Saat... |
|---|---|---|
| [01 — Produk & Alur Pengguna](./01-produk-dan-alur.md) | Visi, profil pengguna, kebutuhan fungsional/non-fungsional, daftar fitur & 9 rute halaman aktual, alur end-to-end, serta batas demo/roadmap | Ingin memahami apa yang dilakukan aplikasi dan bagaimana pengguna memakainya |
| [02 — Arsitektur & Kontrak API](./02-arsitektur-dan-api.md) | Arsitektur 3 lapis, stack teknologi, struktur direktori, skema 9 model Prisma, kontrak 11 API route, analitik funnel, entitlement Free/Pro, serta setup & testing | Ingin memahami struktur teknis, database, endpoint, atau menjalankan proyek |
| [03 — Mesin Perhitungan & Guardrail AI](./03-mesin-perhitungan.md) | Dana darurat, survei risiko, matriks alokasi, preferensi instrumen, FV of Annuity & multi-tujuan opsi A, Planner goal-driven, trade-off, dan guardrail AI | Ingin menelusuri rumus matematika, aturan bisnis, dan batas AI |
| [04 — Sistem Desain & Antarmuka](./04-sistem-desain-ui.md) | Bahasa visual Apple Workspace Semi-CMS, token warna WCAG AA, tipografi & `tabular-nums`, tata letak `WorkspaceShell` desktop/mobile, aksesibilitas, dan status migrasi UI | Ingin memahami atau melanjutkan desain UI, komponen `components/ui/`, dan mobile view |

---

## Dokumen Pendukung & Arsip Historis

Dokumen di bawah tetap dipertahankan di repositori dengan perannya masing-masing:

| File / Folder | Peran & Catatan |
|---|---|
| [`../CARA-HITUNG.md`](../CARA-HITUNG.md) | Penjelasan rumus keuangan versi ramah awam lengkap dengan contoh langkah demi langkah |
| [`../RUMUS.md`](../RUMUS.md) | Referensi teknis seluruh persamaan matematika, kebijakan pembulatan, validasi API, serta dokumentasi modul planner legacy |
| [`./bab3-perancangan.md`](./bab3-perancangan.md), [`./mockup-dashboard.svg`](./mockup-dashboard.svg), [`./mockup-rekomendasi.svg`](./mockup-rekomendasi.svg) | Naskah perancangan sistem (BAB 3) beserta diagram/mockup awal untuk kebutuhan laporan |
| [`./adr/`](./adr/001-deterministic-engine-vs-llm.md) | *Architecture Decision Records* ([ADR-001](./adr/001-deterministic-engine-vs-llm.md), [ADR-002](./adr/002-multi-goal-option-a-aggregation.md), [ADR-003](./adr/003-prisma-pg-adapter-supabase-tls.md), [ADR-004](./adr/004-ai-guardrails-tool-calling-and-evals.md)) |
| [`../.kiro/steering/`](../.kiro/steering/) | Ringkasan konteks kerja (`product.md`, `structure.md`, `tech.md`) |
| [`../.kiro/specs/`](../.kiro/specs/) | **Arsip historis per fitur** (`financial-planner`, `budget-planner`, `active-goal`, `usp-enhancements`, `partner-placement`, `ai-action-plan`, `apple-inspired-ui-refresh`). Catatan: beberapa spec awal masih menyebut konsep lama yang telah disuperseksi (mis. satu Tujuan Aktif tunggal atau preset 50/30/20) |
| [`../dokumentasi.md`](../dokumentasi.md) & [`../README.md`](../README.md) | Dokumentasi root dan panduan setup cepat |
| [`../PRD.md`](../PRD.md), [`../DESIGN.md`](../DESIGN.md), [`../REQUIREMENTS.md`](../REQUIREMENTS.md), [`../TASKS.md`](../TASKS.md) | Arsip dokumen fase PoC awal (saat aplikasi masih berupa chatbot halaman penuh) |
