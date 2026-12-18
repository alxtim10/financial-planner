# ADR-001: Pemisahan Mesin Perhitungan Deterministik vs Narasi LLM

- **Status:** Diterima
- **Tanggal:** 2026-12-18

## Konteks
Tabungin menargetkan pengguna pemula perencanaan keuangan pribadi. Dalam domain finansial, ketepatan angka (alokasi aset, setoran bulanan *Future Value of Annuity*, cakupan dana darurat, dan kelayakan anggaran) harus konsisten, dapat diaudit, dan bebas halusinasi.

## Keputusan
Seluruh perhitungan finansial dipisahkan sebagai **pure functions** tanpa ketergantungan I/O, UI, maupun database di `lib/investment/`, `lib/planner/`, dan `lib/financial/`. Model bahasa (Google Gemini) hanya bertugas menyusun narasi edukatif dari fakta terhitung.

## Konsekuensi
- **Positif:** Setiap rumus teruji otomatis oleh Vitest, hasilnya 100% deterministik, dan mudah diaudit ulang di `RUMUS.md`.
- **Negatif:** Penambahan skenario perhitungan baru mengharuskan pembaruan eksplisit pada pure function serta skema validasinya.
