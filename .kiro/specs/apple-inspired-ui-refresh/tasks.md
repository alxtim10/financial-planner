# Implementation Plan

## Overview

Rencana ini memigrasikan seluruh pengalaman pengguna akhir ke sistem visual Apple-inspired yang telah diadaptasi untuk Tabungin. Pekerjaan dilakukan bertahap dari token dan primitive, lalu halaman inti, wizard, halaman pendukung, chat, audit aksesibilitas, dan validasi akhir. Tidak ada task yang mengubah kontrak API, model data, atau kalkulasi finansial.

## Tasks

## 1. Bangun fondasi visual dan pengujian UI

- [x] 1.1 Siapkan environment pengujian komponen
  - Tambahkan development dependency React Testing Library, `user-event`, `jsdom`, dan `fast-check`.
  - Konfigurasikan Vitest agar test komponen dapat memakai DOM tanpa mengubah test pure function yang sudah ada.
  - Tambahkan helper setup dan cleanup yang dibutuhkan oleh test UI.
  - _Requirements: 7.8, 7.9, 8.2, 8.3, 8.4, 8.6_

- [x] 1.2 Implementasikan Token Visual dan kelas komponen global
  - Perbarui `app/globals.css` dengan Gallery White, Studio Mist, Ink, Slate, Hairline, Miami Blue, token kontras, status, radius, spacing, fokus, dan motion.
  - Pertahankan alias token lama selama migrasi agar halaman admin dan komponen yang belum dimigrasikan tidak rusak.
  - Tambahkan kelas `.ui-*` untuk kontrol, field, section card, data card, eyebrow, focus ring, dan status.
  - Pastikan primary action memakai warna teks yang lolos WCAG AA pada Miami Blue, nilai finansial memakai angka tabular, kartu utama tanpa shadow, dan Reduced Motion menonaktifkan gerakan non-esensial.
  - _Requirements: 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 3.1, 3.2, 3.5, 4.1, 4.2, 4.3, 4.4, 4.5, 8.1, 8.5_

- [x] 1.3 Buat primitive presentasional bersama
  - Implementasikan `PageShell`, `PageHeader`, `SectionSurface`, dan `StatusNotice` di `components/ui/` sesuai interface design.
  - Jaga primitive tetap presentasional, server-compatible bila memungkinkan, dan tidak mengimpor logika bisnis atau API.
  - Tambahkan component test untuk varian width, tone, heading, aria label, role, dan live region.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.5, 2.6, 3.1, 3.2, 3.6, 3.8, 4.6, 4.7, 4.8, 4.9_

- [x] 1.4 Perbarui root layout dan navigasi konteks
  - Ubah bahasa dokumen menjadi `id`, pertahankan Geist, dan integrasikan ruang aman untuk pemicu chat global.
  - Selaraskan `PageBackNav` dan pola utility action dengan focus ring, touch target, dan Kontrol Sekunder baru.
  - Pastikan perubahan tidak menambahkan navigasi atau flow baru.
  - _Requirements: 2.1, 2.7, 4.2, 4.4, 4.5, 8.2, 8.4, 8.7, 9.1_

## 2. Susun ulang hierarki dashboard

- [x] 2.1 Migrasikan shell, header, dan ringkasan dashboard
  - Gunakan shell wide dan header hero adaptif untuk judul, deskripsi, plan status, logout, dan entry point chat.
  - Susun profil finansial sebagai satu kelompok tiga metrik responsif dengan nilai tabular dan empty state yang jelas.
  - Tempatkan CTA profil atau Investasi sesuai state pengguna tanpa mengubah tujuan tautannya.
  - _Requirements: 2.1, 2.2, 2.3, 2.4, 2.7, 3.4, 3.5, 3.7, 5.1, 5.2, 5.3, 5.6, 5.8, 5.9_

- [x] 2.2 Migrasikan komponen tujuan, dana darurat, dan navigasi fitur
  - Restyle `GoalsListCard`, `GoalEditor`, `EmergencyFundCard`, `HomeChatBar`, dan kartu navigasi dashboard menggunakan surface datar dan radius baru.
  - Pertahankan aksi tambah, ubah, hapus, konfirmasi destruktif, status dana darurat, event chat, dan seluruh tautan fitur.
  - Kurangi kartu bersarang serta kotak ikon yang tidak menambah makna, tanpa menghilangkan ikon atau teks status informatif.
  - _Requirements: 3.3, 3.6, 3.7, 3.8, 4.6, 4.7, 4.8, 4.9, 4.10, 5.4, 5.5, 5.7, 9.1, 9.4, 9.6_

- [~] 2.3 Tambahkan test state utama dashboard
  - Uji render dashboard untuk kondisi tanpa profil, dengan profil, plan Free, plan Pro, tanpa tujuan, dan dengan beberapa tujuan.
  - Uji bahwa CTA, label status, nilai Rupiah, aksi tujuan, dan tautan sekunder tetap tersedia dengan hierarki baru.
  - _Requirements: 3.7, 5.1, 5.2, 5.3, 5.4, 5.5, 5.6, 5.7, 5.8, 5.9, 9.1, 9.6_

## 3. Migrasikan pengalaman Profil Finansial

- [~] 3.1 Restyle halaman profil dan form tanpa mengubah submit
  - Gunakan shell compact, header bersama, surface 28 piksel, field 16 piksel, dan status notice yang sesuai.
  - Pertahankan format input Rupiah, catatan cakupan pengeluaran, validasi klien, payload `POST /api/profile`, success sebelum redirect, dan nilai valid saat API gagal.
  - Pastikan label, hint, error, `aria-invalid`, `aria-describedby`, loading, disabled, dan focus ring tetap benar.
  - _Requirements: 2.1, 2.2, 3.1, 3.2, 3.6, 4.1, 4.4, 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 8.1, 8.2, 8.3, 8.6, 9.1, 9.2, 9.6_

- [~] 3.2 Tambahkan component test form profil
  - Uji label dan hint, error field, focus keyboard, loading, pencegahan submit ganda, success, kegagalan API, dan preservasi nilai input.
  - Verifikasi payload tetap identik dengan kontrak yang ada.
  - _Requirements: 4.5, 4.6, 4.7, 4.8, 4.9, 4.10, 8.2, 8.3, 8.6, 9.2_

## 4. Checkpoint fondasi dan halaman inti

- [~] 4.1 Jalankan checkpoint fondasi, dashboard, dan profil
  - Jalankan test komponen dan test logika yang relevan, lalu perbaiki kegagalan sebelum melanjutkan.
  - Jalankan lint untuk file yang sudah dimigrasikan dan pastikan tidak ada perubahan route API, model data, atau kalkulasi.
  - Periksa dashboard dan profil pada lebar 320, 768, dan 1440 piksel untuk overflow, kontras, fokus, serta tabrakan pemicu chat.
  - _Requirements: 2.3, 2.4, 2.7, 8.1, 8.2, 8.3, 9.1, 9.2, 9.3, 9.4_

## 5. Migrasikan alur Investasi

- [~] 5.1 Restyle halaman, stepper, pemilih tujuan, dan survei risiko
  - Terapkan shell compact, header bersama, stepper semantik, Kartu Utama, dan kontrol baru pada `InvestmentWizard`, `GoalSelector`, serta `RiskSurvey`.
  - Tampilkan status langkah aktif, selesai, dan belum dimulai dengan teks atau ikon selain warna.
  - Pertahankan state tujuan, jawaban risiko, pilihan instrumen, navigasi kembali, validasi, dan payload rekomendasi.
  - _Requirements: 2.1, 2.3, 3.6, 4.1, 4.2, 4.4, 4.5, 4.6, 6.1, 6.2, 6.3, 8.2, 8.3, 8.4, 9.1, 9.2_

- [~] 5.2 Susun ulang loading, error, dan hasil Investasi
  - Pisahkan ringkasan, komposisi, proyeksi, affordability warning, breakdown per tujuan/instrumen, Pro lock, partner placement, disclaimer, dan restart menjadi section yang dapat dipindai.
  - Gunakan status semantik untuk loading/error dan sediakan retry yang kembali ke langkah relevan.
  - Pertahankan seluruh angka, format Rupiah, satuan bulan, tooltip instrumen, entitlement, disclosure partner, dan event analitik.
  - _Requirements: 3.3, 3.4, 3.5, 3.6, 3.8, 4.7, 4.8, 4.10, 6.4, 6.5, 6.7, 6.8, 7.5, 8.6, 9.1, 9.3, 9.4, 9.5, 9.6_

- [~] 5.3 Tambahkan test komponen dan regresi Investasi
  - Uji status stepper, preservasi input antar-langkah, loading, retry, hasil Free/Pro, warning keterjangkauan, disclaimer, dan partner placement.
  - Verifikasi request rekomendasi dan hasil fixture tidak berubah secara semantik.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.5, 6.7, 6.8, 8.6, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

## 6. Migrasikan alur Planner

- [~] 6.1 Restyle halaman, stepper, pemilih tujuan, dan form Planner
  - Terapkan shell compact, header, stepper semantik, Kartu Utama, field, serta kontrol baru pada `PlannerWizard`, `GoalSelector`, dan `BudgetForm`.
  - Pertahankan agregasi multi-tujuan, override satu kali, validasi, state form, dan payload budget.
  - _Requirements: 2.1, 2.3, 3.6, 4.1, 4.2, 4.4, 4.5, 4.6, 6.1, 6.2, 6.3, 8.2, 8.3, 8.4, 9.1, 9.2_

- [~] 6.2 Susun ulang hasil Planner, trade-off, dan AI Action Plan
  - Pisahkan target tabungan, alokasi tiga pos, feasibility, trade-off, AI Action Plan, aksi hitung ulang, dan disclaimer menjadi section yang jelas.
  - Pertahankan one-click apply, grounding AI, kuota bersama, error/retry, format Rupiah, dan satuan bulan.
  - Pastikan severity memakai ikon dan teks selain warna serta status dinamis dapat diumumkan.
  - _Requirements: 3.4, 3.5, 3.6, 3.8, 4.7, 4.8, 4.9, 4.10, 6.4, 6.6, 6.7, 8.6, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

- [~] 6.3 Tambahkan test komponen dan regresi Planner
  - Uji status stepper, preservasi input, loading, retry, feasibility ok/tight/impossible, penerapan trade-off, AI Action Plan, dan disclaimer.
  - Verifikasi payload budget dan expected result fixture tetap sama.
  - _Requirements: 6.1, 6.2, 6.3, 6.4, 6.6, 6.7, 8.6, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6_

## 7. Migrasikan halaman pendukung

- [~] 7.1 Restyle login dan komponen autentikasi
  - Gunakan shell compact, header, panel 28 piksel, dan satu Kontrol Primer untuk mode demo.
  - Pertahankan penjelasan mode demo, submit login, error, loading, redirect, dan Disclaimer Edukatif.
  - _Requirements: 2.1, 4.1, 4.4, 4.7, 4.8, 4.10, 7.1, 7.2, 8.2, 8.6, 9.1, 9.4, 9.5_

- [~] 7.2 Restyle halaman upgrade dan billing
  - Susun manfaat, perbandingan kuota, pricing tiers, status plan, toggle harga, dan aksi upgrade sebagai chapter terpisah.
  - Pertahankan harga server-side, entitlement helper, stub upgrade, dan event `upgrade_clicked`.
  - _Requirements: 2.1, 2.4, 3.3, 3.4, 3.6, 4.1, 4.2, 7.1, 7.3, 8.2, 9.1, 9.2, 9.4_

- [~] 7.3 Restyle halaman konsultan dan lead booking
  - Terapkan grid responsif dan kartu datar yang mempertahankan identitas, spesialisasi, aksi booking, aksi kontak, pesan, dan persetujuan snapshot.
  - Pertahankan validasi, status submit, error, link eksternal, dan event analitik.
  - _Requirements: 2.3, 2.4, 3.2, 3.6, 4.1, 4.2, 4.7, 4.8, 4.9, 4.10, 7.1, 7.4, 8.2, 8.6, 9.1, 9.2, 9.4, 9.5_

- [~] 7.4 Restyle halaman dan kartu partner
  - Terapkan shell standard, grid responsif, Kartu Utama, disclosure yang jelas, dan kontrol eksternal yang konsisten.
  - Pertahankan filter kategori kanonik, urutan offer, fallback semua offer, disclosure, URL, dan event partner.
  - _Requirements: 2.3, 2.4, 3.2, 3.6, 7.1, 7.5, 8.2, 9.1, 9.4, 9.5_

- [~] 7.5 Tambahkan test halaman pendukung
  - Uji konten login demo, state paket Free/Pro, harga, aksi upgrade, kartu konsultan, consent snapshot, booking error/success, kartu partner, dan disclosure.
  - Verifikasi request dan event yang dipicu tetap sama.
  - _Requirements: 7.2, 7.3, 7.4, 7.5, 8.4, 8.6, 9.1, 9.2, 9.4, 9.5_

## 8. Restyle dan perbaiki aksesibilitas chat

- [~] 8.1 Migrasikan presentasi `ChatDrawer`, `ChatInterface`, dan `MessageBubble`
  - Gunakan trigger ringkas tanpa shadow, drawer dengan Hairline, surface datar, field dan kontrol baru, serta scroll lokal untuk tabel markdown lebar.
  - Pertahankan initial prompt, quick prompts, streaming, sentinel error, kuota, event `chat_opened`, dan endpoint chat.
  - _Requirements: 2.7, 3.2, 4.1, 4.2, 4.4, 7.1, 7.6, 7.7, 8.1, 8.4, 8.5, 9.1, 9.2, 9.4_

- [~] 8.2 Implementasikan focus trap, focus restoration, dan live status chat
  - Simpan elemen pemicu/elemen aktif, fokuskan kontrol bermakna saat dibuka, putar fokus pada batas dialog, tutup via Escape, dan kembalikan fokus saat ditutup.
  - Pertahankan scroll lock dan tambahkan semantik live region untuk streaming, success, serta error yang relevan.
  - _Requirements: 4.5, 7.6, 7.7, 7.8, 7.9, 8.2, 8.3, 8.4, 8.5, 8.6_

- [~] 8.3 PBT — Tulis property test untuk focus containment drawer chat
  - Gunakan `fast-check` untuk menghasilkan urutan `Tab` dan `Shift+Tab` dengan panjang bervariasi selama minimal 100 iterasi.
  - Buktikan bahwa fokus selalu berada di dalam drawer saat terbuka dan membungkus dari elemen terakhir ke pertama atau sebaliknya.
  - Tautkan test satu-ke-satu dengan Property 1 pada design.
  - _Requirements: 7.8_

- [~] 8.4 Tambahkan integration test interaksi chat
  - Uji buka/tutup dengan mouse dan keyboard, Escape, focus restoration, body scroll lock, accessible names, initial prompt, dan pemicu event `chat_opened`.
  - Uji status streaming dan error tanpa mengubah request atau konsumsi kuota.
  - _Requirements: 7.6, 7.7, 7.9, 8.2, 8.3, 8.4, 8.6, 9.2, 9.4_

## 9. Audit lintas halaman dan dokumentasi

- [~] 9.1 Audit aksesibilitas dan konsistensi seluruh komponen pengguna akhir
  - Periksa nama aksesibel tombol ikon, urutan fokus, touch target 44 piksel, status non-warna, input description, live region, angka tabular, radius, shadow, gradient, dan bobot font.
  - Perbaiki semua temuan pada halaman pengguna akhir tanpa memperluas scope ke dashboard admin.
  - _Requirements: 1.7, 1.8, 1.9, 3.1, 3.2, 3.5, 3.6, 4.4, 4.5, 4.6, 4.8, 8.1, 8.2, 8.3, 8.4, 8.6_

- [~] 9.2 Lakukan smoke review responsif dan Reduced Motion
  - Verifikasi seluruh Halaman Pengguna Akhir pada viewport 320, 375, 768, 1024, dan 1440 piksel.
  - Pastikan tidak ada scroll horizontal halaman, tabrakan pemicu chat, teks terpotong, atau grid yang gagal beradaptasi.
  - Aktifkan Reduced Motion dan verifikasi transformasi serta animasi non-esensial dinonaktifkan.
  - _Requirements: 2.3, 2.4, 2.5, 2.6, 2.7, 4.4, 8.5_

- [~] 9.3 Bersihkan kompatibilitas sementara dan perbarui dokumentasi produk
  - Cari pemakaian token serta kelas visual lama; hapus alias hanya jika tidak lagi dipakai oleh halaman pengguna akhir atau dashboard admin.
  - Perbarui `dokumentasi.md` dengan sistem visual, cakupan halaman, keputusan kontras Miami Blue, aksesibilitas chat, dan batas bahwa flow bisnis tidak berubah.
  - _Requirements: 1.1, 1.4, 7.1, 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

## 10. Verifikasi akhir

- [~] 10.1 Jalankan seluruh validasi proyek
  - Jalankan `npm test`, `npm run lint`, dan `npm run build`.
  - Perbaiki seluruh kegagalan yang disebabkan perubahan UI dan ulangi validasi sampai lulus.
  - Pastikan property-based test focus trap menjalankan minimal 100 iterasi.
  - _Requirements: 7.8, 8.1, 8.2, 9.1, 9.2, 9.3, 9.4_

- [~] 10.2 Audit regresi dan batas scope pada diff akhir
  - Pastikan tidak ada perubahan Prisma, endpoint API, payload, rumus finansial, satuan bulan, autentikasi, entitlement, kuota, atau analitik kecuali test fixture yang diperlukan.
  - Pastikan disclaimer edukatif, disclosure partner, consent snapshot, format Rupiah, dan semua flow utama tetap tersedia.
  - Catat hasil smoke review responsif dan temuan yang sengaja berada di luar scope.
  - _Requirements: 9.1, 9.2, 9.3, 9.4, 9.5, 9.6, 9.7_

## Notes

- Kerjakan task sesuai wave pada dependency graph; task dalam wave yang sama dapat berjalan paralel bila tidak menyentuh file yang sama.
- Task 8.3 adalah satu-satunya task property-based testing dan harus dipetakan ke Property 1 pada design.
- Jalankan checkpoint sebelum melanjutkan ke wave berikutnya yang bergantung padanya.
- Jangan mengimplementasikan fitur baru atau refactor bisnis di luar kebutuhan migrasi visual.

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["1.1", "1.2"] },
    { "id": 1, "tasks": ["1.3", "1.4"] },
    { "id": 2, "tasks": ["2.1", "3.1"] },
    { "id": 3, "tasks": ["2.2", "3.2"] },
    { "id": 4, "tasks": ["2.3"] },
    { "id": 5, "tasks": ["4.1"] },
    { "id": 6, "tasks": ["5.1", "6.1", "7.1", "7.2", "7.3", "7.4", "8.1"] },
    { "id": 7, "tasks": ["5.2", "6.2", "7.5", "8.2"] },
    { "id": 8, "tasks": ["5.3", "6.3", "8.3", "8.4"] },
    { "id": 9, "tasks": ["9.1"] },
    { "id": 10, "tasks": ["9.2"] },
    { "id": 11, "tasks": ["9.3"] },
    { "id": 12, "tasks": ["10.1"] },
    { "id": 13, "tasks": ["10.2"] }
  ]
}
```
