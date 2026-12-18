# Requirements Document

## Introduction

Dokumen ini mendefinisikan penyegaran antarmuka Tabungin berdasarkan prinsip visual dalam `apple-design-reference.md`, dengan adaptasi untuk aplikasi perencanaan keuangan yang berisi data, formulir, dan wizard. Penyegaran mencakup seluruh pengalaman pengguna akhir, tetapi tidak mengubah alur bisnis, kalkulasi, API, persistensi, autentikasi, entitlement, atau analitik yang sudah ada. Identitas utama Tabungin tetap memakai Miami Blue, Bahasa Indonesia, dan tipografi Geist/system; referensi Apple dipakai sebagai arah hierarki, ruang, surface, bentuk, serta pengendalian aksen, bukan sebagai salinan halaman produk.

Dashboard admin analitik tidak termasuk cakupan wajib penyegaran ini. Perubahan pada dashboard admin hanya boleh dilakukan bila diperlukan untuk menjaga kompatibilitas Token Visual bersama.

## Glossary

- **Sistem Antarmuka Tabungin**: Lapisan presentasi aplikasi Tabungin yang terdiri dari halaman Next.js, komponen React, dan gaya Tailwind CSS.
- **Halaman Pengguna Akhir**: Halaman login, dashboard, profil finansial, investasi, planner, konsultan, partner, upgrade, serta antarmuka chat; tidak termasuk dashboard admin analitik.
- **Alur Produk**: Urutan interaksi dan aturan bisnis yang sudah ada untuk login, profil, tujuan, investasi, planner, chat, upgrade, partner, dan booking konsultan.
- **Token Visual**: Variabel desain bersama untuk warna, tipografi, jarak, radius, border, surface, dan gerakan.
- **Miami Blue**: Warna identitas Tabungin yang tersedia melalui `var(--accent)` dengan nilai dasar `#00b4d8`.
- **Gallery White**: Surface putih `#ffffff` untuk kanvas utama dan area konten utama.
- **Studio Mist**: Surface abu-abu muda `#f5f5f7` untuk section alternatif dan area pendukung.
- **Ink**: Warna teks utama `#1d1d1f`.
- **Slate**: Warna teks sekunder yang memenuhi kebutuhan kontras pada surface tempat teks ditampilkan.
- **Hairline**: Garis pemisah satu piksel dengan warna netral yang tidak memakai efek bayangan.
- **Kartu Utama**: Container tingkat section yang mengelompokkan satu konteks tugas, ringkasan, atau hasil.
- **Kartu Data**: Container ringkas untuk satu atau beberapa nilai finansial yang saling terkait.
- **Kontrol Primer**: Tombol yang menjalankan aksi utama pada suatu langkah atau halaman.
- **Kontrol Sekunder**: Tombol untuk aksi alternatif, kembali, membatalkan, atau melihat detail.
- **Status Interaksi**: Keadaan default, hover, focus, active, disabled, loading, success, warning, dan error pada kontrol atau konten.
- **Wizard**: Alur bertahap pada Investasi atau Planner yang mempertahankan urutan dan aturan bisnis saat ini.
- **Breakpoint Mobile**: Lebar viewport dari 320 piksel sampai kurang dari 640 piksel.
- **Breakpoint Desktop**: Lebar viewport 1024 piksel atau lebih.
- **Teknologi Asistif**: Perangkat lunak seperti pembaca layar atau navigasi keyboard yang membantu pengguna mengoperasikan aplikasi.
- **Indikator Fokus**: Penanda visual yang terlihat saat elemen interaktif menerima fokus keyboard.
- **Reduced Motion**: Preferensi sistem pengguna untuk mengurangi animasi melalui `prefers-reduced-motion`.
- **WCAG AA**: Tingkat kesesuaian AA pada Web Content Accessibility Guidelines 2.2 untuk kontras dan pengoperasian antarmuka.
- **Disclaimer Edukatif**: Pernyataan bahwa simulasi Tabungin bukan nasihat keuangan tersertifikasi.

## Requirements

### Requirement 1: Fondasi visual Tabungin

**User Story:** Sebagai pengguna, saya ingin seluruh aplikasi memiliki bahasa visual yang konsisten dan tenang, sehingga saya dapat memahami informasi finansial tanpa gangguan dekoratif.

#### Acceptance Criteria

1.1 THE Sistem Antarmuka Tabungin SHALL mendefinisikan Token Visual untuk Gallery White, Studio Mist, Ink, Slate, Hairline, Miami Blue, radius, jarak, dan tipografi.

1.2 THE Sistem Antarmuka Tabungin SHALL memakai Gallery White sebagai kanvas utama Halaman Pengguna Akhir.

1.3 THE Sistem Antarmuka Tabungin SHALL memakai Studio Mist hanya untuk section alternatif, area pendukung, atau surface yang membutuhkan pemisahan dari Gallery White.

1.4 THE Sistem Antarmuka Tabungin SHALL memakai Miami Blue sebagai warna aksen merek untuk Kontrol Primer, tautan, dan indikator aktif.

1.5 THE Sistem Antarmuka Tabungin SHALL memakai Ink untuk teks utama dan Slate untuk teks sekunder.

1.6 THE Sistem Antarmuka Tabungin SHALL memakai Geist atau font system sebagai tipografi antarmuka tanpa bergantung pada ketersediaan SF Pro.

1.7 THE Sistem Antarmuka Tabungin SHALL membatasi bobot tipografi antarmuka umum pada 400, 500, atau 600.

1.8 IF sebuah surface membutuhkan pemisahan visual, THEN THE Sistem Antarmuka Tabungin SHALL memakai perbedaan warna surface atau Hairline sebelum memakai bayangan.

1.9 THE Sistem Antarmuka Tabungin SHALL menghindari gradient dekoratif pada Halaman Pengguna Akhir.

### Requirement 2: Hierarki halaman dan tata letak responsif

**User Story:** Sebagai pengguna, saya ingin setiap halaman memiliki urutan informasi yang jelas, sehingga saya dapat mengenali konteks, tugas utama, dan langkah berikutnya dengan cepat.

#### Acceptance Criteria

2.1 THE Sistem Antarmuka Tabungin SHALL menyusun setiap Halaman Pengguna Akhir dengan urutan navigasi konteks, judul halaman, penjelasan singkat, konten utama, aksi utama, dan Disclaimer Edukatif bila disclaimer saat ini tersedia.

2.2 THE Sistem Antarmuka Tabungin SHALL membedakan judul halaman, judul section, label, teks isi, dan keterangan melalui skala tipografi yang konsisten.

2.3 WHILE viewport berada pada Breakpoint Mobile, THE Sistem Antarmuka Tabungin SHALL menampilkan konten utama dalam satu kolom tanpa scroll horizontal halaman.

2.4 WHILE viewport berada pada Breakpoint Desktop, THE Sistem Antarmuka Tabungin SHALL memanfaatkan ruang horizontal tambahan untuk kelompok data atau konten yang dapat dipindai secara paralel.

2.5 WHILE viewport berada pada Breakpoint Desktop, THE Sistem Antarmuka Tabungin SHALL mempertahankan lebar baca teks penjelas agar tidak melebihi 75 karakter rata-rata per baris.

2.6 THE Sistem Antarmuka Tabungin SHALL memberi jarak vertikal yang lebih besar antar-section daripada jarak antar-elemen dalam satu section.

2.7 THE Sistem Antarmuka Tabungin SHALL menjaga tombol chat global agar tidak menutupi judul, aksi halaman, notifikasi, atau Kontrol Primer.

### Requirement 3: Surface, kartu, dan penyajian data finansial

**User Story:** Sebagai pengguna, saya ingin data finansial tersusun dalam kelompok yang jelas tanpa terlalu banyak kotak, sehingga saya dapat membandingkan angka dengan mudah.

#### Acceptance Criteria

3.1 THE Sistem Antarmuka Tabungin SHALL memakai radius 28 piksel pada Kartu Utama dan media berukuran besar.

3.2 THE Sistem Antarmuka Tabungin SHALL menampilkan Kartu Utama tanpa drop shadow dekoratif.

3.3 THE Sistem Antarmuka Tabungin SHALL membatasi penggunaan Kartu Data bersarang hanya pada nilai yang perlu dibandingkan atau dipisahkan secara semantik.

3.4 WHEN beberapa nilai finansial ditampilkan sebagai satu kelompok, THE Sistem Antarmuka Tabungin SHALL menyelaraskan label, nilai, dan satuan secara konsisten.

3.5 WHEN nominal Rupiah ditampilkan, THE Sistem Antarmuka Tabungin SHALL memakai angka tabular bila font yang digunakan mendukung fitur tersebut.

3.6 WHEN status finansial berjenis success, warning, atau error ditampilkan, THE Sistem Antarmuka Tabungin SHALL memakai teks atau ikon selain warna untuk menyampaikan makna status.

3.7 WHEN data belum tersedia, THE Sistem Antarmuka Tabungin SHALL menampilkan empty state yang menjelaskan tindakan berikutnya.

3.8 WHEN sebuah informasi bersifat sekunder, THE Sistem Antarmuka Tabungin SHALL menurunkan penekanannya tanpa mengurangi keterbacaan.

### Requirement 4: Kontrol, formulir, dan umpan balik

**User Story:** Sebagai pengguna, saya ingin kontrol dan formulir mudah dikenali serta memberi umpan balik yang jelas, sehingga saya dapat menyelesaikan tugas finansial tanpa ragu.

#### Acceptance Criteria

4.1 THE Sistem Antarmuka Tabungin SHALL menampilkan Kontrol Primer sebagai tombol Miami Blue dengan teks yang memiliki kontras WCAG AA.

4.2 THE Sistem Antarmuka Tabungin SHALL menampilkan Kontrol Sekunder sebagai kontrol netral atau ber-outline tanpa fill Miami Blue dominan.

4.3 THE Sistem Antarmuka Tabungin SHALL memakai bentuk pill untuk aksi ringkas dan radius konsisten untuk tombol formulir berukuran penuh.

4.4 THE Sistem Antarmuka Tabungin SHALL mempertahankan tinggi area interaktif minimum 44 piksel untuk tombol utama, input, checkbox, dan pemicu dialog.

4.5 WHEN sebuah input menerima fokus keyboard, THE Sistem Antarmuka Tabungin SHALL menampilkan Indikator Fokus yang terlihat dan tidak hanya bergantung pada perubahan warna latar.

4.6 IF nilai input tidak valid, THEN THE Sistem Antarmuka Tabungin SHALL menampilkan pesan error Bahasa Indonesia yang terhubung secara programatis ke input terkait.

4.7 WHILE sebuah aksi sedang diproses, THE Sistem Antarmuka Tabungin SHALL menampilkan status loading dan mencegah pengiriman aksi yang sama secara berulang.

4.8 IF sebuah kontrol dinonaktifkan, THEN THE Sistem Antarmuka Tabungin SHALL membedakan kondisi disabled dari kondisi aktif melalui tampilan dan atribut semantik.

4.9 WHEN sebuah aksi berhasil, THE Sistem Antarmuka Tabungin SHALL menampilkan umpan balik success sebelum atau bersamaan dengan perpindahan konteks.

4.10 IF sebuah aksi gagal, THEN THE Sistem Antarmuka Tabungin SHALL mempertahankan input pengguna yang masih valid.

### Requirement 5: Dashboard dan navigasi fitur

**User Story:** Sebagai pengguna, saya ingin dashboard menonjolkan kondisi keuangan dan tindakan terpenting, sehingga saya dapat melanjutkan perencanaan tanpa membaca semua kartu.

#### Acceptance Criteria

5.1 WHEN pengguna membuka dashboard, THE Sistem Antarmuka Tabungin SHALL menampilkan status profil finansial sebelum navigasi fitur sekunder.

5.2 WHEN profil finansial tersedia, THE Sistem Antarmuka Tabungin SHALL menampilkan pemasukan, pengeluaran, dan tabungan saat ini sebagai satu kelompok ringkasan yang dapat dipindai.

5.3 IF profil finansial belum tersedia, THEN THE Sistem Antarmuka Tabungin SHALL menampilkan satu Kontrol Primer untuk melengkapi profil.

5.4 WHEN profil finansial tersedia, THE Sistem Antarmuka Tabungin SHALL menampilkan indikator dana darurat dalam hierarki yang sama dengan ringkasan kondisi keuangan.

5.5 THE Sistem Antarmuka Tabungin SHALL menampilkan daftar tujuan sebagai section pengelolaan utama tanpa mengubah aksi tambah, ubah, atau hapus yang sudah ada.

5.6 THE Sistem Antarmuka Tabungin SHALL menampilkan aksi melanjutkan ke investasi sebagai Kontrol Primer setelah konteks profil dan tujuan.

5.7 THE Sistem Antarmuka Tabungin SHALL menampilkan Profil, Investasi, Planner, Konsultan, Upgrade, dan fitur lain yang tersedia sebagai navigasi sekunder dengan penekanan lebih rendah daripada Kontrol Primer dashboard.

5.8 WHERE pengguna memiliki entitlement Pro, THE Sistem Antarmuka Tabungin SHALL menampilkan status Pro dengan gaya ringkas yang tidak bersaing dengan judul halaman.

5.9 WHERE pengguna tidak memiliki entitlement Pro, THE Sistem Antarmuka Tabungin SHALL menyediakan akses menuju halaman upgrade tanpa menjadikannya aksi utama dashboard.

### Requirement 6: Wizard, hasil perhitungan, dan status proses

**User Story:** Sebagai pengguna, saya ingin langkah dan hasil perencanaan tetap jelas setelah penyegaran visual, sehingga saya tidak kehilangan konteks selama proses Investasi atau Planner.

#### Acceptance Criteria

6.1 WHILE pengguna menjalankan Wizard, THE Sistem Antarmuka Tabungin SHALL menampilkan langkah aktif, langkah selesai, dan langkah yang belum dimulai secara berbeda.

6.2 WHILE pengguna menjalankan Wizard, THE Sistem Antarmuka Tabungin SHALL mempertahankan label langkah yang dapat dipahami oleh Teknologi Asistif.

6.3 WHEN Wizard berpindah langkah, THE Sistem Antarmuka Tabungin SHALL mempertahankan data valid yang telah dimasukkan pada langkah sebelumnya.

6.4 WHILE hasil sedang dihitung, THE Sistem Antarmuka Tabungin SHALL menampilkan status proses di area konten hasil.

6.5 WHEN hasil Investasi tersedia, THE Sistem Antarmuka Tabungin SHALL membedakan ringkasan utama, komposisi, proyeksi, peringatan keterjangkauan, dan tindakan lanjutan melalui section yang dapat dipindai.

6.6 WHEN hasil Planner tersedia, THE Sistem Antarmuka Tabungin SHALL membedakan target tabungan, pembagian anggaran, kelayakan, trade-off, dan AI Action Plan melalui section yang dapat dipindai.

6.7 IF perhitungan gagal, THEN THE Sistem Antarmuka Tabungin SHALL menyediakan aksi mencoba kembali tanpa memaksa pengguna mengulang seluruh Alur Produk.

6.8 WHERE detail hasil dikunci oleh entitlement, THE Sistem Antarmuka Tabungin SHALL menjelaskan detail yang dikunci dan menyediakan akses menuju halaman upgrade.

### Requirement 7: Halaman pendukung dan chat

**User Story:** Sebagai pengguna, saya ingin halaman login, upgrade, konsultan, partner, serta chat mengikuti bahasa visual yang sama, sehingga pengalaman terasa sebagai satu produk.

#### Acceptance Criteria

7.1 THE Sistem Antarmuka Tabungin SHALL menerapkan Token Visual yang sama pada halaman login, upgrade, konsultan, partner, dan antarmuka chat.

7.2 WHEN halaman login ditampilkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan penjelasan mode demo dan satu aksi masuk yang dominan.

7.3 WHEN halaman upgrade ditampilkan, THE Sistem Antarmuka Tabungin SHALL membedakan manfaat, perbandingan paket, harga, dan aksi upgrade tanpa mengubah entitlement atau harga yang disediakan server.

7.4 WHEN daftar konsultan ditampilkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan identitas, spesialisasi, aksi booking, dan aksi kontak untuk setiap konsultan.

7.5 WHEN daftar partner ditampilkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan disclosure konten partner dan pemisahan visualnya dari rekomendasi deterministik.

7.6 WHEN chat tertutup, THE Sistem Antarmuka Tabungin SHALL menampilkan pemicu chat yang ringkas dan dapat diakses keyboard.

7.7 WHEN chat dibuka, THE Sistem Antarmuka Tabungin SHALL menampilkan drawer yang memisahkan percakapan, input pesan, status streaming, dan aksi tutup secara jelas.

7.8 WHILE drawer chat terbuka, THE Sistem Antarmuka Tabungin SHALL membatasi fokus keyboard di dalam dialog sampai drawer ditutup.

7.9 WHEN drawer chat ditutup, THE Sistem Antarmuka Tabungin SHALL mengembalikan fokus keyboard ke elemen yang sebelumnya membuka drawer.

### Requirement 8: Aksesibilitas dan gerakan

**User Story:** Sebagai pengguna dengan beragam kemampuan dan perangkat, saya ingin antarmuka tetap terbaca dan dapat dioperasikan, sehingga seluruh tugas utama dapat diselesaikan tanpa hambatan.

#### Acceptance Criteria

8.1 THE Sistem Antarmuka Tabungin SHALL memenuhi kontras WCAG AA untuk teks, ikon informatif, border input aktif, dan Indikator Fokus.

8.2 THE Sistem Antarmuka Tabungin SHALL memungkinkan seluruh Alur Produk utama dioperasikan dengan keyboard.

8.3 THE Sistem Antarmuka Tabungin SHALL mempertahankan urutan fokus yang mengikuti urutan visual dan semantik konten.

8.4 THE Sistem Antarmuka Tabungin SHALL menyediakan nama aksesibel untuk tombol berikon.

8.5 WHILE Reduced Motion aktif, THE Sistem Antarmuka Tabungin SHALL menonaktifkan animasi transformasi dan perpindahan yang tidak diperlukan untuk memahami perubahan status.

8.6 WHEN status loading, success, warning, atau error berubah secara dinamis, THE Sistem Antarmuka Tabungin SHALL mengumumkan perubahan yang relevan melalui semantik yang dapat dibaca Teknologi Asistif.

8.7 THE Sistem Antarmuka Tabungin SHALL menetapkan bahasa dokumen sebagai Bahasa Indonesia.

### Requirement 9: Preservasi perilaku produk

**User Story:** Sebagai pemilik produk, saya ingin penyegaran antarmuka tidak mengubah perilaku bisnis yang sudah berjalan, sehingga perubahan dapat dirilis tanpa regresi fungsional.

#### Acceptance Criteria

9.1 WHEN penyegaran antarmuka diterapkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan Alur Produk yang sudah ada.

9.2 WHEN penyegaran antarmuka diterapkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan kontrak request dan response API yang sudah ada.

9.3 WHEN penyegaran antarmuka diterapkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan seluruh kalkulasi finansial deterministik tanpa perubahan hasil.

9.4 WHEN penyegaran antarmuka diterapkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan autentikasi, isolasi data pengguna, rate limit, entitlement, dan pencatatan analitik yang sudah ada.

9.5 WHEN penyegaran antarmuka diterapkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan seluruh teks disclaimer, disclosure partner, dan persetujuan snapshot konsultan yang sudah ada.

9.6 WHEN penyegaran antarmuka diterapkan, THE Sistem Antarmuka Tabungin SHALL mempertahankan format Rupiah dan satuan jangka waktu bulan yang sudah ada.

9.7 IF sebuah perubahan visual memerlukan perubahan pada urutan bisnis atau aturan kalkulasi, THEN THE Sistem Antarmuka Tabungin SHALL menolak perubahan tersebut dari cakupan fitur ini.
