# Design Document

## Overview

Penyegaran ini menerapkan bahasa visual yang terinspirasi dari prinsip Apple pada seluruh halaman pengguna akhir Tabungin, tetapi disesuaikan untuk aplikasi finansial yang berorientasi tugas. Implementasi mempertahankan seluruh flow, request API, state bisnis, kalkulasi, autentikasi, entitlement, analitik, dan persistensi. Perubahan berpusat pada token global, shell halaman, hierarki konten, surface tanpa bayangan, kontrol yang konsisten, penyajian data finansial, dan aksesibilitas interaksi.

Referensi Apple iPhone Duo Gallery diadaptasi untuk aplikasi finansial yang berorientasi tugas. Tabungin tidak memakai fotografi produk atau carousel pemasaran, melainkan memakai ritme pita penuh bergantian (`Gallery White #ffffff` ↔ `Studio Mist #f5f5f7`), Sticky Product Local Navigation Bar, hero editorial terpusat, kartu utama 28 piksel tanpa bayangan, tipografi sistem Apple (`-apple-system` / `SF Pro`) dengan fallback Geist, serta aksen Apple Blue (`#0071e3` untuk pill CTA kompak dan `#0066cc` untuk tautan teks — keduanya lolos kontras WCAG AA dengan teks putih di atas `#0071e3`).

### Sasaran desain

- Membuat seluruh halaman pengguna akhir terasa sebagai satu produk.
- Mengurangi kartu bersarang, bayangan, dan dekorasi yang bersaing dengan angka finansial.
- Memperjelas urutan konteks, data, keputusan, dan aksi berikutnya.
- Memanfaatkan ruang desktop tanpa merusak pengalaman satu kolom di mobile.
- Menutup celah aksesibilitas pada fokus, status dinamis, dan dialog chat.
- Menjaga perilaku produk dan hasil kalkulasi tetap identik.

### Di luar cakupan

- Perubahan model Prisma, migrasi database, route API, dan kontrak payload.
- Perubahan rumus investasi, planner, dana darurat, atau trade-off.
- Perubahan alur login, entitlement, kuota chat, booking, partner, dan analitik.
- Redesign wajib untuk `/admin/analytics`; halaman ini hanya menerima token global yang kompatibel.
- Penambahan fotografi, ilustrasi pemasaran, carousel, gradient, atau dark mode.

## Key Decisions

### 1. Adaptasi produk, bukan replika Apple

Skala hero dan komponen pemasaran dalam referensi tidak cocok untuk form dan dashboard finansial. Tabungin mengambil prinsip white gallery, Studio Mist, radius 28 piksel, tipografi 400–600, pemisahan melalui surface, dan penggunaan aksen yang hemat. Halaman tugas memakai judul responsif 32–48 piksel, bukan 80 piksel.

### 2. Token global menjadi sumber kebenaran visual

`app/globals.css` tetap menjadi sumber token Tailwind v4. Token lama dipetakan ke nama semantik agar komponen lama tidak rusak selama migrasi. Token baru mencakup surface, teks, hairline, aksen, warna status, radius, ukuran kontrol, jarak section, fokus, dan durasi gerakan.

### 3. Surface menggantikan elevasi

Kartu utama memakai `Gallery White` di atas section `Studio Mist`, atau `Studio Mist` di atas kanvas putih. Kartu utama tidak memakai drop shadow. Hairline hanya dipakai saat perbedaan surface belum cukup untuk menunjukkan batas atau saat kontrol memerlukan affordance.

### 4. Kontras mengalahkan kemiripan literal

`#0071e3` (Apple Pricing Blue) dipakai pada Kontrol Primer kompak dengan `--on-accent: #ffffff` (kontras ~4,65:1, lolos WCAG AA). Tautan teks memakai `#0066cc` (`--accent-link`, kontras > 5:1 pada Gallery White dan Studio Mist) tanpa mengubah seluruh navigasi menjadi biru.

### 5. Ekstraksi komponen hanya untuk pola yang benar-benar berulang

Shell dan header halaman saat ini berulang di hampir semua route. Implementasi menambahkan komponen presentasional kecil untuk pola tersebut. Form, wizard, dan kartu hasil tetap berada di scope masing-masing agar perubahan visual tidak memindahkan logika bisnis.

### 6. Migrasi dilakukan berlapis

Urutan implementasi: token dan primitive, shell halaman, dashboard, form/wizard, hasil, halaman pendukung, chat, lalu audit aksesibilitas dan regresi. Token lama tetap tersedia sampai seluruh komponen pengguna akhir selesai dipindahkan.

## Architecture

```mermaid
flowchart TD
    Tokens[app/globals.css\nToken visual + kelas komponen] --> Layout[app/layout.tsx\nBahasa dokumen + ChatDrawer]
    Tokens --> Primitives[components/ui\nPageShell + PageHeader + SectionSurface + StatusNotice]
    Primitives --> Pages[Halaman pengguna akhir]
    Primitives --> Domain[Komponen domain yang sudah ada]
    Domain --> Dashboard[Dashboard + tujuan + dana darurat]
    Domain --> Wizards[Investasi + Planner]
    Domain --> Supporting[Login + Upgrade + Konsultan + Partner]
    Layout --> Chat[ChatDrawer + ChatInterface + MessageBubble]
    Existing[API + lib bisnis + Prisma] --> Domain
    Existing --> Chat
```

Tidak ada dependency baru dari `lib/` bisnis ke komponen UI. Komponen tetap memanggil endpoint yang sama dan menerima tipe domain yang sama.

## Visual System

### Color tokens

Token berikut ditambahkan atau dipetakan dalam `:root` dan `@theme inline`:

| Token | Nilai awal | Pemakaian |
|---|---:|---|
| `--background` / `--gallery-white` | `#ffffff` | Kanvas utama |
| `--surface` / `--studio-mist` | `#f5f5f7` | Section alternatif |
| `--surface-raised` | `#ffffff` | Kartu di atas Studio Mist |
| `--surface-subtle` | `#fafafc` | Area informasi sekunder |
| `--border` / `--hairline` | `#d6d6d6` | Garis satu piksel |
| `--foreground` / `--ink` | `#1d1d1f` | Teks utama |
| `--muted` / `--slate` | `#707070` | Teks sekunder |
| `--accent` | `#00b4d8` | Fill aksen dan indikator aktif |
| `--accent-link` | warna cyan gelap yang lolos AA | Tautan teks |
| `--accent-soft` | cyan sangat muda | Surface informasi merek |
| `--on-accent` | warna gelap yang lolos AA | Teks pada `--accent` |
| `--focus-ring` | cyan gelap | Outline fokus |
| `--success-*` | hijau semantik | Status berhasil |
| `--warning-*` | amber semantik | Status perlu perhatian |
| `--danger-*` | merah semantik | Error dan aksi destruktif |

Nilai final `--accent-link`, `--on-accent`, dan token status dipilih berdasarkan pemeriksaan rasio kontras terhadap surface pemakaiannya. Kelas yang masih mengasumsikan `text-white` pada `bg-[var(--accent)]` dimigrasikan ke `text-[var(--on-accent)]`.

### Typography

- Font: Geist dari `next/font/google`, dengan fallback `system-ui`, `-apple-system`, `BlinkMacSystemFont`, dan `Segoe UI`.
- Display dashboard: `clamp(2.5rem, 6vw, 4rem)`, weight 600, tracking negatif ringan.
- Judul halaman tugas: `clamp(2rem, 4vw, 3rem)`, weight 600.
- Judul section: 24–32 piksel, weight 600.
- Judul kartu: 17–21 piksel, weight 600.
- Body: 16–17 piksel, line-height 1.5.
- Keterangan: 13–14 piksel, line-height minimal 1.4.
- Nilai finansial: weight 500–600 dan `font-variant-numeric: tabular-nums`.
- Tidak ada bobot 700 pada antarmuka umum.

### Spacing and shape

- Base unit: 4 piksel.
- Gap dalam kelompok: 8–20 piksel.
- Padding kartu: 20 piksel mobile, 28–32 piksel desktop.
- Gap antar-section: 48 piksel mobile, 72–90 piksel desktop.
- Radius kartu utama/media: 28 piksel.
- Radius kartu data/input: 16 piksel.
- Radius tombol ringkas dan badge aksi: penuh/pill.
- Tinggi kontrol interaktif utama: minimal 44 piksel.
- Bayangan dekoratif kartu dihapus. Drawer memakai hairline kiri dan backdrop; tidak memerlukan `shadow-2xl`.

### Shared CSS component classes

`app/globals.css` menyediakan kelas semantik kecil di `@layer components` untuk mengurangi string Tailwind yang berbeda-beda:

```css
.ui-focus-ring
.ui-primary-action
.ui-secondary-action
.ui-icon-action
.ui-field
.ui-section-card
.ui-data-card
.ui-eyebrow
.ui-status-info
.ui-status-success
.ui-status-warning
.ui-status-danger
```

Kelas ini hanya mengatur presentasi dan state visual. Layout khusus domain tetap menggunakan utility Tailwind di komponen terkait.

## Components and Interfaces

### `components/ui/PageShell.tsx`

Shell server-compatible untuk margin, padding aman dari pemicu chat, lebar konten, dan jarak section.

```ts
interface PageShellProps {
  width?: "compact" | "standard" | "wide";
  tone?: "white" | "mist";
  children: React.ReactNode;
  className?: string;
}
```

Pemetaan lebar:

- `compact`: form dan wizard, maksimal sekitar 704 piksel.
- `standard`: upgrade, konsultan, partner, maksimal sekitar 960 piksel.
- `wide`: dashboard, maksimal sekitar 1120 piksel.

Pada mobile, seluruh varian memakai padding horizontal 16 piksel. Pada desktop, padding meningkat menjadi 24–32 piksel. Shell memberi ruang kanan yang cukup pada header tingkat atas agar pemicu chat tidak menutup aksi.

### `components/ui/PageHeader.tsx`

Header yang menyatukan eyebrow, judul, deskripsi, dan aksi opsional.

```ts
interface PageHeaderProps {
  eyebrow?: string;
  icon?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  size?: "hero" | "page";
}
```

`hero` hanya digunakan dashboard atau halaman pemasaran seperti upgrade. `page` digunakan form/wizard. Komponen tidak menyimpan state dan tidak mengubah navigasi.

### `components/ui/SectionSurface.tsx`

Container untuk Kartu Utama dan section alternatif.

```ts
interface SectionSurfaceProps {
  as?: "section" | "div" | "article";
  tone?: "white" | "mist" | "subtle";
  bordered?: boolean;
  ariaLabel?: string;
  children: React.ReactNode;
  className?: string;
}
```

Default radius 28 piksel dan tanpa bayangan. `bordered` digunakan untuk form, kartu interaktif, atau batas yang tidak cukup terlihat melalui surface.

### `components/ui/StatusNotice.tsx`

Presentasi seragam untuk informasi, success, warning, dan error.

```ts
interface StatusNoticeProps {
  tone: "info" | "success" | "warning" | "danger";
  title?: string;
  icon: React.ReactNode;
  live?: "polite" | "assertive";
  children: React.ReactNode;
}
```

Komponen selalu menyertakan ikon dan teks. `live` dipakai hanya untuk perubahan status dinamis agar konten statis tidak diumumkan berulang.

### Kontrol berbasis kelas

Tombol dan tautan tetap memakai elemen native `button` atau `Link`. Tidak dibuat komponen polymorphic baru karena pola submit, link, dan tombol ikon memiliki semantik berbeda. Kelas `.ui-primary-action`, `.ui-secondary-action`, dan `.ui-icon-action` memberi gaya konsisten tanpa menyembunyikan atribut native seperti `type`, `disabled`, `aria-label`, atau `aria-current`.

## Page Composition

### Root layout

`app/layout.tsx`:

- Mengubah `lang="en"` menjadi `lang="id"`.
- Mempertahankan Geist dan Geist Mono.
- Mempertahankan `ChatDrawer` global.
- Tidak menambahkan navigasi global baru karena produk saat ini memakai dashboard sebagai hub.

### Login

- Memakai `PageShell width="compact"` dan satu panel login 28 piksel.
- Penjelasan mode demo tetap terlihat sebelum form.
- Tombol masuk menjadi satu-satunya Kontrol Primer.
- Disclaimer tetap berada setelah form.

### Dashboard

Dashboard memakai komposisi pita penuh bergantian ala halaman produk iPhone Duo Apple:

1. Sticky Product Local Navigation Bar (`52px`): judul `Tabungin`, tautan ringkas fitur, status Pro / Upgrade Pro, dan `LogoutButton`.
2. Pita Gallery White (`#ffffff`): hero terpusat (kicker polos, judul display besar, deskripsi singkat, pasangan CTA pill, dan `HomeChatBar` berbentuk kapsul).
3. Pita Studio Mist (`#f5f5f7`): ringkasan kondisi finansial dalam 3 kartu putih besar `28px` + `EmergencyFundCard` 2 kolom di atas surface putih (atau satu kartu ajakan bila belum ada profil).
4. Pita Gallery White (`#ffffff`): `GoalsListCard` dalam grid `28px` + panel konversi menuju Investasi.
5. Pita Studio Mist (`#f5f5f7`): grid kartu fitur sekunder yang bersih + footer hairline berisi disclaimer edukatif.

### Profile

- Header halaman menggunakan shell compact.
- Dana darurat yang sudah ada tampil sebagai section sebelum form.
- Form menjadi satu surface 28 piksel dengan field 16 piksel.
- Ikon field dipertahankan bila membantu pengenalan, tetapi tidak harus berada dalam kotak aksen terpisah.
- Hint, note pengeluaran, error, loading, dan success tidak berubah secara perilaku.

### Investment Wizard

- Stepper memakai tiga status dengan teks dan ikon, bukan warna saja.
- Pada mobile, label langkah tetap tersedia secara visual atau melalui teks yang tidak terpotong; `aria-current="step"` dipertahankan.
- `GoalSelector`, `RiskSurvey`, dan loading/error/result memakai Kartu Utama 28 piksel.
- Result memisahkan ringkasan, komposisi, proyeksi, affordability warning, partner placement, dan aksi restart menjadi chapter visual.
- Semua payload dan state `selectedGoals`, `riskAnswers`, `selectedInstruments`, serta `monthlySurplus` tetap sama.

### Planner Wizard

- Stepper dan shell mengikuti Investasi.
- Form tujuan dan pendapatan tidak mengubah agregasi multi-tujuan.
- Result membedakan target tabungan, alokasi tiga pos, feasibility, trade-off, AI Action Plan, dan disclaimer.
- Trade-off one-click apply dan kuota AI Action Plan tetap bekerja seperti sebelumnya.

### Consultants and Partners

- Grid satu kolom mobile dan dua atau tiga kolom pada ruang yang cukup.
- Kartu konsultan mempertahankan identitas, spesialisasi, booking, snapshot consent, dan kontak.
- Kartu partner mempertahankan label “Konten partner”, disclosure, kategori, dan link eksternal.
- Aksi utama dan sekunder dibedakan tanpa membuat seluruh kartu berwarna aksen.

### Upgrade

- Header dapat memakai skala hero sedang, bukan hero 80 piksel.
- Manfaat, perbandingan kuota, pricing tiers, dan CTA menjadi chapter terpisah.
- Harga dan status plan tetap berasal dari server.
- Plan Pro dapat memakai Hairline atau indikator ringkas; tidak memakai glow atau gradient.

### Chat

`ChatDrawer` memperoleh perbaikan dialog sekaligus restyle:

- Simpan elemen pemicu pada `triggerRef`.
- Saat dibuka, simpan `document.activeElement`, fokuskan kontrol pertama yang bermakna, dan kunci scroll body.
- Tangani `Tab` dan `Shift+Tab` untuk mempertahankan fokus di dalam dialog.
- `Escape` menutup dialog.
- Saat ditutup, kembalikan fokus ke elemen pemicu sebelumnya.
- Panel desktop tetap dari kanan dengan hairline kiri; mobile memakai lebar penuh.
- Status streaming dan error memiliki live region yang sesuai.
- Backdrop dan panel mematuhi Reduced Motion.
- Event `chat_opened`, initial prompt, streaming, kuota, dan endpoint tidak berubah.

## Data Models

Tidak ada perubahan model database atau tipe finansial. Perubahan state hanya pada presentasi:

```ts
interface DialogFocusState {
  previouslyFocused: HTMLElement | null;
  firstFocusable: HTMLElement | null;
  lastFocusable: HTMLElement | null;
}
```

State ini tidak perlu diekspor sebagai tipe domain. Implementasi dapat menggunakan refs lokal di `ChatDrawer`.

State wizard tetap:

```ts
type InvestmentStep = 1 | 2 | 3;
type PlannerStep = 1 | 2 | 3;
```

Data `FinancialProfile`, `Goal`, `InvestmentRecommendation`, `GoalBudgetResult`, `TradeOffOption`, plan, booking, dan chat message tetap memakai tipe yang ada. Tidak ada serialisasi baru.

## Responsive Behavior

| Area | Mobile 320–639 | Tablet 640–1023 | Desktop ≥1024 |
|---|---|---|---|
| Shell | Satu kolom, padding 16 | Padding 24 | Lebar compact/standard/wide |
| Header | Judul dan aksi bertumpuk | Aksi dapat sejajar | Aksi utility sejajar kanan |
| Metrik | Satu kolom | Dua atau tiga kolom sesuai ruang | Tiga kolom |
| Grid fitur | Satu kolom | Dua kolom | Dua atau tiga kolom |
| Wizard | Stepper ringkas, label aman | Label penuh | Label penuh dan ruang hasil lebih lega |
| Dialog chat | Lebar penuh | Maksimal sekitar 448 | Maksimal sekitar 480 |
| Tombol | Full-width bila aksi utama form | Sesuai konten | Sesuai hierarki |

Tidak ada `overflow-x` pada halaman. Grafik bar proporsi memakai container responsif. Tabel markdown di chat boleh memiliki scroll lokal bila isi model terlalu lebar.

## Accessibility Design

### Keyboard and focus

- Semua aksi menggunakan elemen native.
- `.ui-focus-ring` memakai outline/ring yang terlihat dengan offset dari surface.
- Tombol ikon selalu memiliki `aria-label`.
- Stepper memakai list semantik dan `aria-current="step"`.
- Error field memakai `aria-invalid` dan `aria-describedby`.
- Loading dan success yang dinamis memakai `role="status"` atau `aria-live="polite"`.
- Error dinamis memakai `role="alert"` atau `aria-live="assertive"` sesuai urgensi.
- Chat menerapkan focus trap dan focus restoration.

### Contrast

Kontras diperiksa untuk pasangan berikut:

- Ink pada Gallery White dan Studio Mist.
- Slate pada Gallery White dan Studio Mist.
- `--on-accent` pada Miami Blue.
- `--accent-link` pada Gallery White dan Studio Mist.
- Teks status pada surface status masing-masing.
- Focus ring terhadap semua surface.

Ikon dekoratif diberi `aria-hidden` bila tidak menambah informasi. Ikon yang menyampaikan status selalu disertai teks.

### Motion

Animasi dibatasi pada opacity dan translasi pendek 200–300 ms. Di bawah `prefers-reduced-motion: reduce`, smooth scroll, transform drawer, hover scale, fade-in, dan typing bounce yang tidak penting dinonaktifkan. Spinner loading boleh tetap bergerak jika dibutuhkan untuk memahami proses, tetapi status teks tetap tersedia.

## Error Handling

Penyegaran visual tidak mengubah sumber error atau retry. Presentasi diseragamkan:

- **Field error:** di bawah field, terhubung dengan `aria-describedby`, input pengguna dipertahankan.
- **API error form:** `StatusNotice tone="danger"`, tidak mengosongkan field valid.
- **Loading:** berada di area hasil atau tombol terkait dan mencegah submit ganda.
- **Success:** diumumkan secara sopan sebelum redirect atau refresh.
- **Wizard calculation error:** retry kembali ke langkah yang relevan, bukan awal flow.
- **Chat stream error:** tetap mengikuti sentinel dan mekanisme saat ini, tetapi tampil melalui status yang dapat diumumkan.
- **Delete goal:** konfirmasi dan error tetap ada; aksi destruktif memakai label dan warna semantik.

Pesan tetap dalam Bahasa Indonesia dan tidak menampilkan detail internal.

## Migration Plan

1. Tambahkan token baru, alias token lama, kelas komponen, style fokus, dan Reduced Motion di `app/globals.css`.
2. Tambahkan primitive presentasional `PageShell`, `PageHeader`, `SectionSurface`, dan `StatusNotice`.
3. Perbarui root layout dan pola navigasi kembali.
4. Migrasikan dashboard dan komponen tujuan/dana darurat.
5. Migrasikan profil, field, dan status form.
6. Migrasikan shell, stepper, form, loading, error, dan hasil Investasi.
7. Migrasikan shell, stepper, form, result, trade-off, dan AI Action Plan Planner.
8. Migrasikan login, upgrade, konsultan, partner, dan billing components.
9. Restyle chat dan implementasikan focus trap/focus restoration.
10. Audit seluruh halaman pengguna akhir pada mobile dan desktop, lalu perbarui `dokumentasi.md`.

Setiap tahap harus tetap dapat dibangun. Alias token lama baru boleh dihapus setelah pencarian memastikan tidak ada komponen pengguna akhir yang menggunakannya.

## Correctness Properties

### Property 1: Chat Drawer Focus Containment

*For any* urutan aksi keyboard yang terdiri dari `Tab` dan `Shift+Tab`, selama drawer chat terbuka dan memiliki sedikitnya satu elemen fokus, `ChatDrawer` SHALL menjaga elemen aktif setelah setiap aksi tetap berada di dalam drawer. Perpindahan dari elemen fokus terakhir dengan `Tab` kembali ke elemen pertama, sedangkan perpindahan dari elemen pertama dengan `Shift+Tab` kembali ke elemen terakhir.

**Validates: Requirements 7.8**

Invariant ini diuji dengan `fast-check` dan React Testing Library menggunakan minimal 100 iterasi. Generator menghasilkan urutan arah tab dengan panjang bervariasi, termasuk urutan yang melintasi batas pertama/terakhir berulang kali. Acceptance criteria lain diarahkan ke example, edge-case, integration, atau smoke test karena berkaitan dengan rendering, layout, dan side effect UI.

## Testing Strategy

Mayoritas acceptance criteria berkaitan dengan rendering, layout, aksesibilitas, dan side effect UI sehingga diuji melalui contoh, integrasi komponen, smoke test, dan pemeriksaan visual. Satu property-based test dipakai untuk invariant focus trap pada drawer chat.

### Static validation

- `npm run lint` untuk JSX, TypeScript, hook, dan atribut.
- `npm run build` untuk memastikan seluruh server/client component dan Tailwind berhasil dikompilasi.
- Pencarian kelas untuk memastikan kartu utama tidak lagi memakai drop shadow dan tombol aksen tidak memakai teks putih yang gagal kontras.

### Component tests

Tambahkan environment DOM untuk Vitest dengan React Testing Library, `user-event`, `jsdom`, dan `fast-check` sebagai development dependencies. Cakupan utama:

- `PageShell` dan `PageHeader` merender struktur semantik dan varian yang benar.
- `StatusNotice` merender ikon, teks, role, dan live region sesuai tone.
- Field form mempertahankan label, hint, `aria-invalid`, dan `aria-describedby`.
- Stepper Investasi dan Planner menandai langkah aktif dengan `aria-current`.
- Loading mencegah submit ganda dan error tidak menghapus input valid.
- `ChatDrawer` membuka/menutup via keyboard, menutup via Escape, dan mengembalikan fokus.
- Pengujian generatif `ChatDrawer` mempertahankan fokus di dalam dialog untuk urutan `Tab`/`Shift+Tab` selama minimal 100 iterasi.
- Tombol berikon penting memiliki nama aksesibel.

### Integration and regression tests

- Flow login demo menuju dashboard tetap sama.
- Profil dapat disimpan dan mengarahkan pengguna seperti sebelumnya.
- Tujuan dapat ditambah, diubah, dan dihapus.
- Investasi tetap mengirim payload yang sama serta menampilkan hasil, lock Pro, retry, dan partner placement.
- Planner tetap menghitung, menerapkan trade-off, dan meminta AI Action Plan.
- Booking konsultan, snapshot consent, kontak, upgrade, dan event chat tetap terpicu.
- Suite logika finansial yang ada harus tetap lulus tanpa perubahan expected value.

### Responsive and visual checklist

Lakukan smoke review pada viewport 320, 375, 768, 1024, dan 1440 piksel untuk semua Halaman Pengguna Akhir:

- Tidak ada scroll horizontal halaman.
- Pemicu chat tidak menutup judul atau aksi.
- Judul dan body tidak terpotong.
- Kartu utama memakai radius 28 piksel dan tanpa shadow.
- Grid berubah sesuai breakpoint.
- Nilai Rupiah tetap terbaca dan sejajar.
- State default, hover, focus, disabled, loading, success, warning, dan error terlihat.
- Reduced Motion menonaktifkan gerakan yang tidak diperlukan.

### Requirement traceability

| Area desain | Requirements |
|---|---|
| Token dan visual system | 1.1–1.9 |
| Shell, header, dan responsive layout | 2.1–2.7 |
| Surface dan data finansial | 3.1–3.8 |
| Kontrol, form, dan feedback | 4.1–4.10 |
| Komposisi dashboard | 5.1–5.9 |
| Wizard dan hasil | 6.1–6.8 |
| Halaman pendukung dan chat | 7.1–7.9 |
| Aksesibilitas dan motion | 8.1–8.7 |
| Preservasi behavior | 9.1–9.7 |
