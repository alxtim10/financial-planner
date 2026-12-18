# 01 — Produk & Alur Pengguna

## 1. Visi & Profil Pengguna

**Tabungin** dirancang untuk individu di Indonesia yang ingin menata keuangan pribadinya secara terstruktur tetapi belum tentu memahami seluk-beluk produk investasi atau teori penganggaran.

Permasalahan utama pengguna pemula umumnya bukan kurang niat menabung, melainkan kebingungan menjawab pertanyaan konkret:
- Berapa nominal yang aman dan realistis untuk disisihkan tiap bulan?
- Instrumen apa yang sesuai dengan jangka waktu dan profil risiko?
- Apakah dana darurat saat ini sudah cukup sebelum mulai berinvestasi?

Karena itu, prinsip produk Tabungin adalah:
1. **Konkret, bukan wacana** — menghasilkan nominal Rupiah dan jangka waktu **dalam bulan**, bukan saran abstrak.
2. **Terstruktur & bertahap** — mewajibkan kondisi keuangan dasar (profil finansial) sebelum membuka perencanaan investasi dan anggaran.
3. **Deterministik & dapat ditelusuri** — seluruh angka perhitungan berasal dari fungsi matematika murni, bukan dikarang oleh LLM.
4. **Bahasa Indonesia & disclaimer edukatif** — seluruh halaman memakai istilah yang mudah dipahami pemula dengan pernyataan tegas bahwa simulasi bersifat edukatif, bukan nasihat keuangan tersertifikasi.

---

## 2. Ringkasan Kebutuhan Sistem

### Kebutuhan Fungsional (KF)
- **KF-01 — Autentikasi & isolasi data:** pengguna masuk melalui halaman login; seluruh data finansial terikat pada `userId` dari sesi HTTP-only cookie sehingga tidak tercampur antar-pengguna.
- **KF-02 — Profil finansial (gate wajib):** pengguna mengisi pemasukan bulanan, pengeluaran bulanan (termasuk cicilan dan rata-rata pengeluaran tahunan), dan tabungan likuid saat ini.
- **KF-03 — Evaluasi dana darurat:** sistem menghitung cakupan dana darurat (dalam bulan pengeluaran) beserta klasifikasi `Perlu perhatian`, `Memadai`, atau `Kuat`.
- **KF-04 — Pengelolaan multi-tujuan:** pengguna dapat menambah, mengubah, dan menghapus beberapa tujuan keuangan (nama opsional, target nominal, jangka waktu bulan) dari dashboard.
- **KF-05 — Rekomendasi investasi berbasis aturan:** pengguna memilih satu, beberapa, atau semua tujuan, menjawab 5 pertanyaan survei risiko (plus preferensi kategori instrumen opsional), lalu menerima komposisi alokasi, estimasi return, setoran bulanan, peringatan keterjangkauan, serta rincian per instrumen (Pro).
- **KF-06 — Perencanaan anggaran *goal-driven* & trade-off:** sistem menghitung pos `Ditabung`, `Kebutuhan`, dan `Keinginan` berdasarkan target tujuan, menilai kelayakan (`ok`/`tight`/`impossible`), menawarkan ≤3 opsi penyesuaian satu klik (*Trade-Off Optimizer*), dan menyediakan *AI Action Plan* 30/90/365 hari secara *on-demand*.
- **KF-07 — Asisten AI (*Financial Twin*):** panel drawer chat di semua halaman yang membaca konteks keuangan tersimpan untuk konsultasi naratif, dengan pembatasan kuota harian.
- **KF-08 — Konsultan & partner kontekstual:** direktori konsultan keuangan dengan fitur permintaan konsultasi (*lead capture* + izin snapshot data) serta halaman penawaran partner yang terpisah tegas dari perhitungan alokasi.
- **KF-09 — Monetisasi freemium & analitik funnel:** status paket `Free`/`Pro` di `/upgrade` dan dashboard analitik funnel pemilik produk di `/admin/analytics`.

### Kebutuhan Non-Fungsional (KNF)
- **KNF-01 — Keamanan:** kata sandi di-hash `scrypt`, sesi memakai JWT HS256 di cookie HTTP-only, `userId` selalu dibaca dari sesi server (tidak pernah dari body request).
- **KNF-02 — Keandalan & auditabilitas angka:** logika finansial terpisah sebagai pure function di `lib/` dan terverifikasi unit test Vitest.
- **KNF-03 — Kendali biaya AI:** kuota harian berbasis database (`ChatUsage`) dipakai bersama antara chatbot dan AI Action Plan.
- **KNF-04 — Aksesibilitas & responsif:** bahasa dokumen `id`, navigasi keyboard, indikator fokus terlihat, kontras WCAG AA, `prefers-reduced-motion`, dan tata letak adaptif desktop–mobile (`320px+`).

---

## 3. Peta Halaman & Fitur Aktual

| Rute | Nama Halaman | Akses | Fungsi Utama |
|---|---|---|---|
| `/login` | Masuk | Publik (redirect `/` jika sudah login) | Autentikasi akun demo dan pengantar mode demo |
| `/` | Ringkasan Keuangan (Dashboard) | Wajib login | Workspace utama: bar tanya AI, 3 KPI profil, indikator dana darurat, pengelolaan multi-tujuan, dan navigasi modul |
| `/profile` | Profil Finansial | Wajib login | Form pemasukan, pengeluaran (dengan catatan cicilan/pengeluaran tahunan), tabungan saat ini, serta kartu dana darurat |
| `/investment` | Perencanaan Investasi | Wajib login + `ProfileGate` | Wizard 3 langkah: pilih multi-tujuan (atau isi manual) → survei risiko & preferensi instrumen → kartu hasil rekomendasi |
| `/planner` | Perencanaan Anggaran | Wajib login + `ProfileGate` | Wizard 3 langkah: pilih multi-tujuan → input pendapatan & target → hasil 3 pos, Trade-Off Optimizer, dan AI Action Plan |
| `/consultants` | Konsultan Keuangan | Statis (booking wajib login) | Daftar konsultan keuangan, form "Minta konsultasi" (dengan opsi sertakan ringkasan Financial Twin), dan tombol kontak eksternal |
| `/partners` | Partner Investasi | Statis (query `?c=...` opsional) | Penawaran produk partner sesuai kategori instrumen rekomendasi dengan disclosure "Konten partner" |
| `/upgrade` | Upgrade ke Pro | Wajib login | Manfaat Pro, perbandingan kuota chat Free vs Pro, toggle harga ilustratif bulanan/tahunan, dan tombol upgrade demo |
| `/admin/analytics` | Analitik Funnel | Wajib login + `isAdmin` | Metrik pengguna unik per tahap funnel, conversion rate antar-tahap, metrik niat, dan total event |

Selain 9 rute di atas, tombol **`Tanya AI`** (`ChatDrawer`) tersedia di sudut kanan bawah pada seluruh halaman untuk membuka panel percakapan streaming Gemini.

---

## 4. Alur Pengguna End-to-End

```mermaid
flowchart TD
    A["Pengguna membuka aplikasi"] --> B{"Sudah login?"}
    B -- "Belum" --> C["Halaman /login"]
    C --> D["Dashboard / (Ringkasan Keuangan)"]
    B -- "Sudah" --> D

    D --> E{"Profil finansial tersedia?"}
    E -- "Belum (ProfileGate)" --> F["Halaman /profile"]
    F --> D
    E -- "Sudah" --> G["Kelola Multi-Tujuan & Cek Dana Darurat"]

    G --> H["Wizard /investment"]
    G --> I["Wizard /planner"]
    G --> J["Asisten AI (ChatDrawer / HomeChatBar)"]

    H --> H1["Pilih Tujuan -> Survei Risiko -> Rekomendasi & Partner"]
    I --> I1["Pilih Tujuan -> Form Anggaran -> Hasil, Trade-Off & AI Action Plan"]
    H1 --> K["Tindak Lanjut: /partners atau /consultants"]
    I1 --> K
```

---

## 5. Status Implementasi & Roadmap Produksi

Seluruh alur inti di atas sudah berjalan dan teruji di repositori. Namun, karena Tabungin saat ini berada pada tahap **demo terstruktur**, terdapat batasan yang sengaja ditandai untuk fase produksi berikutnya:

1. **Autentikasi demo satu-pengguna:** `POST /api/auth/login` saat ini melewati pengecekan password dan mengarahkan login ke akun seed `demo` agar penguji dapat masuk dengan satu klik. Helper hash `scrypt` (`lib/auth/password.ts`) sudah tersedia untuk mengaktifkan kembali verifikasi penuh, bersama kebutuhan produksi seperti registrasi mandiri, reset password, rate limiting login, dan proteksi CSRF.
2. **Upgrade Pro masih berupa stub:** `POST /api/billing/upgrade` langsung mengubah `User.plan` menjadi `"pro"` setelah mencatat event `upgrade_clicked`. Pada produksi, proses ini wajib diganti callback *payment gateway* terverifikasi (mis. Midtrans/Xendit).
3. **Direktori konsultan & partner masih ilustratif:** data di `lib/consultants.ts` dan `lib/partners.ts` bersifat placeholder statis; permintaan konsultasi (`Booking`) sudah tersimpan di DB, namun panel admin untuk menindaklanjuti daftar booking serta perjanjian/review kepatuhan OJK untuk partner belum dibuat.
4. **Gate admin fleksibel untuk demo:** jika `ADMIN_USERNAME` kosong, seluruh pengguna login dapat melihat `/admin/analytics`; di produksi wajib dibatasi ke username/peran khusus admin.
5. **Fitur lanjutan (belum dibangun):** pencatatan transaksi harian, pelacakan *cash-flow* bulanan aktual, dan riwayat perbandingan multi-anggaran.
