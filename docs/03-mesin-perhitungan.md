# 03 — Mesin Perhitungan & Guardrail AI

Seluruh angka di Tabungin dihitung oleh **pure functions** di direktori `lib/` tanpa ketergantungan UI, API, atau database. AI hanya bertugas menyusun narasi dan dilarang mengubah angka.

- **Satuan jangka waktu wajib:** **bulan** (`horizonMonths`).
- **Format tampilan Rupiah:** `Rp ${Math.round(v).toLocaleString("id-ID")}` (pembulatan dilakukan di lapisan tampilan; logika inti menjaga presisi).
- Untuk penjelasan dengan contoh angka sehari-hari, lihat [`../CARA-HITUNG.md`](../CARA-HITUNG.md); untuk detail pembulatan dan aturan validasi API lengkap, lihat [`../RUMUS.md`](../RUMUS.md).

---

## 1. Evaluasi Dana Darurat (`lib/financial/emergencyFund.ts`)

Mengukur ketahanan likuiditas pengguna melalui fungsi `evaluateEmergencyFund(currentSavings, expense)`:

- `coverage = currentSavings / expense` (dalam bulan)
- Target ideal = **`6` bulan pengeluaran** (`targetAmount = expense × 6`)
- Kekurangan = `max(0, targetAmount - currentSavings)`

| Cakupan (`coverage`) | Tier | Label UI |
|---|---|---|
| `< 3` bulan | `VULNERABLE` | Perlu perhatian |
| `3 ≤ coverage ≤ 6` bulan | `ADEQUATE` | Memadai |
| `> 6` bulan | `STRONG` | Kuat |

Jika `expense ≤ 0` atau tidak valid, fungsi mengembalikan `coverageMonths = 0` dengan tier netral `ADEQUATE` dan pesan edukatif.

---

## 2. Survei Profil Risiko (`lib/investment/riskScoring.ts`)

Terdiri dari **5 pertanyaan wajib**, masing-masing berbobot bilangan bulat `1..3` (total skor `5..15`). Fungsi `scoreRisk(answers)` bersifat monoton terhadap skor:

| Rentang Skor Total | Profil Risiko |
|---|---|
| `≤ 8` (`CONSERVATIVE_MAX = 8`) | `Konservatif` |
| `9 .. 12` (`MODERATE_MAX = 12`) | `Moderat` |
| `≥ 13` | `Agresif` |

---

## 3. Matriks Alokasi & Preferensi Instrumen (`lib/investment/allocation.ts`)

### 3.1 Bucket Jangka Waktu (`bucketHorizon`)
- `horizonMonths < 24` → bucket `"<2"` (mengabaikan profil risiko)
- `24 ≤ horizonMonths ≤ 60` → bucket `"2-5"`
- `horizonMonths > 60` → bucket `">5"`

### 3.2 Matriks Alokasi (`ALLOCATION_MATRIX`)

| Bucket | Profil Risiko | Komposisi Instrumen | Est. Return Tahunan (`r`) |
|---|---|---|---|
| `<2` (< 24 bln) | Semua | 100% RDPU | `4,75%` (`0.0475`) |
| `2-5` (24–60 bln) | Konservatif | 70% RDPU + 30% SBN/Deposito | `5,5%` (`0.055`) |
| `2-5` (24–60 bln) | Moderat | 50% RDPU + 50% Emas/SBN Ritel | `6,5%` (`0.065`) |
| `2-5` (24–60 bln) | Agresif | 30% RDPU + 40% SBN/RDPT + 30% Emas | `7,5%` (`0.075`) |
| `>5` (> 60 bln) | Konservatif | 50% SBN/RDPT + 30% Emas + 20% Saham | `7,0%` (`0.07`) |
| `>5` (> 60 bln) | Moderat | 40% Saham/Indeks + 40% SBN + 20% Emas | `9,5%` (`0.095`) |
| `>5` (> 60 bln) | Agresif | 70% Saham/Indeks + 20% SBN + 10% Emas | `11,0%` (`0.11`) |

### 3.3 Preferensi Instrumen Opsional (`applyInstrumentPreference`)
Pengguna dapat memilih kategori instrumen dari daftar kanonik `INSTRUMENT_CATEGORIES`:
`RDPU` (`4,75%`), `Deposito/SBN` (`6,0%`), `Emas` (`7,0%`), `Saham/Indeks` (`11,0%`), `RDPT` (`7,5%`).

- Jika pilihan kosong → sistem memakai komposisi penuh dari `ALLOCATION_MATRIX`.
- Jika ada pilihan → slice matriks difilter ke kategori terpilih, dinormalisasi ulang menggunakan metode *largest-remainder* agar total persentase tepat `100%`, dan `annualReturn` dihitung ulang sebagai rata-rata tertimbang slice terpilih.

---

## 4. Proyeksi Investasi & Multi-Tujuan Opsi A

### 4.1 Kontribusi Bulanan (`lib/investment/projection.ts`)
Menggunakan rumus **Future Value of Annuity** dengan `i = r / 12` dan `n = horizonMonths`:

- Jika `i > 0`:
  `PMT = max(0, (FV - PV · (1 + i)^n) · i / ((1 + i)^n - 1))`
- Jika `i = 0` (fallback linear):
  `PMT = max(0, (FV - PV) / n)`

Fungsi `projectInvestment` juga menurunkan:
- `futureValue`: proyeksi nilai akhir dari pertumbuhan `PV` + anuitas `PMT`.
- `totalContributed`: `PV + PMT × n`.
- `totalGrowth`: `futureValue - totalContributed`.
- `perInstrument[]` (khusus tier Pro): pemecahan setoran bulanan menggunakan *largest-remainder* dan estimasi return per kategori instrumen.

### 4.2 Agregasi Multi-Tujuan Opsi A (`lib/investment/multiGoal.ts`)
Saat pengguna memilih beberapa tujuan di wizard Investasi atau Planner:
1. **Target gabungan:** `totalTarget = Σ targetAmount`.
2. **Horizon gabungan (tertimbang):** `round(Σ(targetAmount × horizonMonths) / totalTarget)` (minimal `1` bulan) — dipakai untuk menentukan bucket alokasi tunggal dan prefill Planner.
3. **Alokasi PV & setoran Investasi:** tabungan saat ini (`PV`) dibagi proporsional terhadap bobot `targetAmount` masing-masing tujuan agar tidak dihitung ganda, lalu setoran bulanan dihitung per tujuan menggunakan `annualReturn` alokasi tunggal dan dijumlahkan.

---

## 5. Planner Goal-Driven & Trade-Off Optimizer

### 5.1 Anggaran Berbasis Tujuan (`lib/planner/goalBudget.ts`)
Model Planner aktif memakai **akumulasi murni (tanpa asumsi bunga)** melalui `computeGoalBudget`:
- `monthsN = horizonMonths`
- `ditabung = max(0, targetAmount - currentSavings) / monthsN`
- `alreadyReached = currentSavings >= targetAmount`
- `kebutuhan = monthlyExpense > 0 ? monthlyExpense : Math.round(0.65 × (monthlyIncome - ditabung))`
- `keinginan = monthlyIncome - ditabung - kebutuhan`
- **Persentase turunan (output):** masing-masing pos `÷ monthlyIncome × 100` (`Kebutuhan`, `Keinginan`, `Ditabung`).

**Penilaian kelayakan (`feasibility`):**
- `impossible`: jika `ditabung > monthlyIncome`.
- `ok`: jika `ditabung + kebutuhan ≤ monthlyIncome` dan `keinginan ≥ 5% × monthlyIncome`.
- `tight`: kondisi di antara keduanya (sisa keinginan tipis atau negatif).

> **Catatan modul legacy:** `lib/planner/presets.ts`, `lib/planner/budget.ts`, `lib/planner/savingsProjection.ts`, dan `components/planner/PresetPicker.tsx` berasal dari model preset/persentase lama yang telah disuperseksi dan tidak lagi dipakai di alur aktif.

### 5.2 Trade-Off Optimizer (`lib/planner/tradeoffs.ts`)
Ketika `feasibility.severity !== "ok"`, `computeTradeOffs` menyusun maksimal 3 alternatif penyesuaian yang dapat diterapkan satu klik di UI:
1. `EXTEND_HORIZON`: memperpanjang jangka waktu bulan agar sisa keinginan minimal mencapai ambang aman.
2. `REDUCE_TARGET`: menyesuaikan nominal target agar sesuai kemampuan menabung dalam jangka waktu yang sama.
3. `REDUCE_WANTS`: memangkas porsi keinginan ke batas minimum bila pengeluaran + target masih memungkinkan.

---

## 6. Guardrail AI (Financial Twin & AI Action Plan)

Tabungin menerapkan batas ketat antara **perhitungan** dan **narasi LLM**:

1. **Chatbot Pelengkap (*Financial Twin*) — `lib/ai/financialContext.ts` + `/api/chat`:**
   - Server menyusun ringkasan data riil pengguna (profil, semua tujuan + agregasi opsi A, evaluasi dana darurat, asesmen risiko, rekomendasi terakhir, rencana anggaran terakhir) ke `systemInstruction` Gemini.
   - Model dilarang mengarang data pengguna; seluruh respons bersifat edukatif dan dibatasi kuota harian `ChatUsage`.
2. **AI Action Plan — `lib/ai/actionPlan.ts` + `/api/ai/action-plan`:**
   - Server **mengabaikan** angka `currentSavings` atau hasil hitungan dari klien, lalu menghitung ulang skenario menggunakan `computeGoalBudget` di server.
   - Gemini dipaksa mengeluarkan JSON terstruktur (`responseMimeType: "application/json"` + `responseJsonSchema`) dengan langkah 30/90/365 hari, risiko, dan asumsi.
   - Prompt melarang model membuat nominal baru, menyebut ticker/merek/produk investasi tertentu, atau menjanjikan imbal hasil.
   - Output wajib lolos validasi runtime `parseActionPlan` (ditolak dengan HTTP `502` bila invalid) dan respons selalu menyertakan objek `grounding` dari engine deterministik. Kuota `ChatUsage` hanya bertambah setelah parsing sukses.
