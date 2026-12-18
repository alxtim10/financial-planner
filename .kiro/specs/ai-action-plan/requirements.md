# Requirements Document — AI Action Plan

## Introduction

AI Action Plan menambahkan rencana tindakan naratif pada hasil Planner. Angka keuangan tetap dihitung oleh `computeGoalBudget`; Gemini hanya mengubah fakta deterministik tersebut menjadi ringkasan dan langkah 30/90/365 hari dalam JSON terstruktur. Fitur bersifat edukatif dan tidak memberi rekomendasi produk atau instrumen spesifik.

## Scope

Termasuk dalam increment ini:
- Tombol untuk membuat AI Action Plan dari hasil Planner.
- Endpoint terautentikasi yang menghitung ulang hasil Planner di server.
- Structured output Gemini, validasi runtime, guardrail, kuota, dan tampilan hasil.
- Unit test untuk kontrak, prompt, parsing, dan guardrail.

Tidak termasuk:
- Chat natural-language untuk mengubah skenario.
- Penyimpanan action plan ke database.
- Transaksi, eksekusi investasi, atau rekomendasi produk/ticker.
- Migrasi Prisma atau perubahan pembayaran.

## Requirement 1 — Akses dan trust boundary

**User Story:** Sebagai pengguna, saya ingin action plan memakai data milik saya dan input yang tervalidasi agar rekomendasinya aman dan konsisten.

### Acceptance Criteria
1. `POST /api/ai/action-plan` SHALL mewajibkan session dan mengembalikan `401` tanpa session.
2. Endpoint SHALL mengambil `userId` dari session dan tidak menerima `userId` dari body.
3. Endpoint SHALL menerima `monthlyIncome`, `monthlyExpense`, `targetAmount`, dan `horizonMonths`.
4. Endpoint SHALL menolak input yang tidak berhingga, income/target/horizon non-positif, expense negatif, atau horizon non-integer dengan `400`.
5. Endpoint SHALL mengambil `currentSavings` dari `FinancialProfile` terbaru milik session user, bukan dari body.

## Requirement 2 — Deterministic grounding

**User Story:** Sebagai pengguna, saya ingin AI menjelaskan hasil perhitungan yang dapat diverifikasi, bukan menghitung angka sendiri.

### Acceptance Criteria
1. Endpoint SHALL memanggil `computeGoalBudget` dengan input tervalidasi dan `currentSavings` dari server.
2. Fakta grounding SHALL memuat income, expense, current savings, target, horizon, required monthly saving, kebutuhan, keinginan, dan feasibility.
3. Prompt SHALL menyatakan bahwa fakta grounding adalah satu-satunya sumber angka.
4. Prompt SHALL melarang model membuat kalkulasi, nominal, return, produk, ticker, atau asumsi baru.
5. Response API SHALL mengembalikan fakta grounding bersama action plan agar pengguna dapat membandingkan narasi dengan angka deterministik.

## Requirement 3 — Structured AI output

**User Story:** Sebagai pengembang, saya ingin output AI berkontrak ketat agar UI tidak bergantung pada teks bebas.

### Acceptance Criteria
1. Gemini SHALL dipanggil dengan `responseMimeType: application/json` dan JSON Schema.
2. Action plan SHALL memuat `summary`, `primaryFocus`, `actions`, `risks`, dan `assumptions`.
3. Setiap action SHALL memiliki `timeframe` (`30_days`, `90_days`, atau `365_days`), `priority` (`high`, `medium`, atau `low`), `action`, dan `reason`.
4. Action plan SHALL memiliki 3–6 actions, 1–3 risks, dan 1–4 assumptions.
5. Parser runtime SHALL menolak JSON malformed, field hilang, enum tidak dikenal, array di luar batas, string kosong, dan string terlalu panjang.
6. Output invalid SHALL menghasilkan respons `502` yang ramah tanpa mengirim payload mentah model ke klien.

## Requirement 4 — Guardrail, biaya, dan error handling

**User Story:** Sebagai pemilik produk, saya ingin biaya dan kegagalan AI terkendali.

### Acceptance Criteria
1. Endpoint SHALL memakai model dari `GEMINI_MODEL`, dengan fallback yang sama seperti chatbot.
2. Endpoint SHALL memakai kuota AI harian `ChatUsage` berdasarkan plan pengguna.
3. Kuota habis SHALL menghasilkan `429` sebelum Gemini dipanggil.
4. Kuota SHALL bertambah hanya setelah respons Gemini berhasil diparse dan lolos validasi.
5. API key tidak tersedia SHALL menghasilkan `500` yang ramah.
6. Kegagalan provider SHALL menghasilkan `502` yang ramah dan tidak mengekspos detail internal.
7. Action plan SHALL selalu disertai disclaimer edukatif di UI.

## Requirement 5 — Pengalaman pengguna

**User Story:** Sebagai pengguna Planner, saya ingin menghasilkan dan membaca action plan tanpa keluar dari hasil anggaran.

### Acceptance Criteria
1. Hasil Planner SHALL menampilkan kartu "AI Action Plan" ketika hasil dan input terakhir tersedia.
2. Fitur SHALL berjalan hanya setelah klik pengguna, bukan otomatis, untuk mengendalikan biaya.
3. UI SHALL menampilkan loading, error dengan aksi coba lagi, dan hasil sukses.
4. UI SHALL mengelompokkan actions berdasarkan horizon waktu dan menampilkan prioritas, alasan, risiko, serta asumsi.
5. Menghitung ulang Planner SHALL menghapus action plan lama.
6. UI SHALL memakai Bahasa Indonesia dan token visual aplikasi yang ada.

## Requirement 6 — Observability dan verifikasi

### Acceptance Criteria
1. Generasi sukses SHALL mencatat event kanonik `ai_action_plan_generated` secara fire-and-forget.
2. Metadata event SHALL memuat feasibility dan jumlah actions, tanpa data finansial sensitif.
3. Modul kontrak/prompt/parser SHALL berupa pure functions yang dapat diuji tanpa Gemini atau database.
4. Test SHALL mencakup output valid, malformed JSON, enum salah, batas array, batas string, dan prompt grounding.
5. `npm test` dan `npm run build` SHALL lulus setelah implementasi.
