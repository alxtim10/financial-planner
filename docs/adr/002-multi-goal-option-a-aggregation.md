# ADR-002: Agregasi Multi-Tujuan Menggunakan Opsi A (Single Allocation + Per-Goal Annuity)

- **Status:** Diterima
- **Tanggal:** 2026-12-18

## Konteks
Pengguna dapat memiliki lebih dari satu tujuan keuangan (mis. Dana Darurat 18 bulan dan Dana Rumah 72 bulan). Saat beberapa tujuan dipilih bersamaan di wizard Investasi atau Planner, sistem harus tetap menjaga satu profil risiko yang jelas tanpa menghitung ganda tabungan awal (`currentSavings`).

## Keputusan
Mengadopsi **Agregasi Opsi A** di `lib/investment/multiGoal.ts`:
1. Target gabungan adalah jumlah seluruh `targetAmount`.
2. Horizon gabungan memakai rata-rata tertimbang berdasarkan `targetAmount` hanya untuk memilih bucket matriks alokasi tunggal.
3. Tabungan awal (`PV`) dibagi proporsional menurut bobot `targetAmount` per tujuan, lalu setoran bulanan dihitung per tujuan menggunakan `annualReturn` tunggal dan dijumlahkan.

## Konsekuensi
- **Positif:** Menghindari duplikasi tabungan awal, menjaga satu alokasi yang mudah dipahami pemula, dan identik dengan perhitungan tunggal bila hanya 1 tujuan dipilih.
- **Negatif:** Tidak memisahkan sub-portofolio berbeda per tujuan dalam satu rekomendasi (opsi masa depan jika fitur bucket terpisah dibutuhkan).
