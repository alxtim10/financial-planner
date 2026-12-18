# 04 — Sistem Desain & Antarmuka

## 1. Bahasa Visual: Apple Workspace Semi-CMS

Antarmuka Tabungin memadukan estetika **Apple Gallery** (permukaan datar, kontras tipografi bersih, tanpa bayangan maupun gradient dekoratif) ke dalam struktur **workspace semi-CMS** yang berorientasi tugas:

- **Pemisahan berbasis surface, bukan elevasi:** kanvas kerja memakai **Studio Mist (`#f5f5f7`)**, sementara panel dan kartu konten memakai **Gallery White (`#ffffff`)** dengan sudut **`28px`** (`rounded-[28px]`) dan tanpa drop shadow.
- **Garis pemisah hemat:** batas antar-area navigasi memakai **Hairline (`#d6d6d6`)** 1 piksel.
- **Aksen terkendali:** warna biru hanya dipakai untuk aksi utama kompak dan tautan teks agar perhatian pengguna tetap tertuju pada angka finansial.
- **Tanpa dekorasi berlebihan:** kotak ikon berwarna-warni di tiap metrik atau field dihilangkan; ikon hadir secara monokrom (`#1d1d1f` / `#6e6e73`) sebagai penjelas semantik.

---

## 2. Token Warna & Kontras (WCAG 2.2 AA)

Seluruh token didefinisikan pada `:root` dan `@theme inline` di [`app/globals.css`](../app/globals.css):

| Token | Nilai | Pemakaian & Catatan Kontras |
|---|---|---|
| `--gallery-white` / `--background` | `#ffffff` | Surface kartu, sidebar, header mobile, dan panel form |
| `--studio-mist` / `--surface` | `#f5f5f7` | Kanvas utama workspace dan inset kartu sekunder |
| `--surface-subtle` | `#fafafc` | Surface sekunder lembut (Paper Frost) |
| `--ink` / `--foreground` | `#1d1d1f` | Teks utama, angka KPI, dan heading (`16,83:1` di putih; `15,46:1` di Mist) |
| `--slate` / `--muted` | `#6e6e73` | Teks sekunder, label, dan keterangan (`5,07:1` di putih; `4,66:1` di Mist) |
| `--hairline` / `--border` | `#d6d6d6` | Garis pemisah 1px sidebar, header, dan footer |
| `--field-border` | `#86868b` | Border input aktif (`3,68:1` di putih, lolos batas `3:1` komponen UI) |
| `--accent` | `#0071e3` | Pill aksi primer kompak (Pricing Blue) |
| `--on-accent` | `#ffffff` | Teks pada tombol `--accent` (`4,65:1`, lolos WCAG AA) |
| `--accent-link` / `--focus-ring` | `#0066cc` | Tautan teks dan outline fokus keyboard (`5,57:1` di putih) |
| `--accent-soft` | `#eef6ff` | Tint lembut untuk highlight info & banner Upgrade Pro |
| `--success-*` / `--warning-*` / `--danger-*` / `--info-*` | Semantik | Status berhasil, perlu perhatian, error, dan informasi |

---

## 3. Tipografi & Penyajian Angka

- **Font stack:** `-apple-system, BlinkMacSystemFont, "SF Pro Text", "SF Pro Display", var(--font-geist-sans), system-ui, "Segoe UI", sans-serif` (Geist dimuat via `next/font/google`, dengan fallback monospace Geist Mono).
- **Batas bobot font:** dibatasi pada `400` (regular), `500` (medium), dan `600` (semibold) — tidak memakai bobot `700`.
- **Angka finansial:** seluruh nominal Rupiah, persentase, dan cakupan bulan wajib menggunakan `font-variant-numeric: tabular-nums` (`.ui-number`) agar kolom dan perbandingan angka tetap sejajar.

---

## 4. Tata Letak Workspace & Responsivitas Mobile

### 4.1 Kerangka Utama (`WorkspaceShell`)
Komponen [`components/ui/WorkspaceShell.tsx`](../components/ui/WorkspaceShell.tsx) menyatukan layout seluruh halaman aplikasi (`/` dashboard, `/profile`, `/investment`, `/planner`, `/consultants`, `/partners`, `/upgrade`, `/admin/analytics`):

- **Desktop (`lg` ≥ `1024px`):**
  - **Sidebar kiri tetap (`248px`)** berlatar `#ffffff` dengan merek `Tabungin`, badge `Pro`, daftar rute navigasi (rute aktif ditandai `aria-current="page"`), tautan `Upgrade ke Pro`, dan `Keluar`.
  - **Area kerja (`<main>`)** di atas `#f5f5f7` dengan lebar konten adaptif (`compact` `760px`, `standard` `960px`, `wide` `1080px`).
- **Mobile & Tablet (`< 1024px`):**
  - **Top bar sticky (`52px`)** berisi merek, status Pro / tautan Upgrade, dan `Keluar`.
  - **Strip navigasi cepat horizontal** (`overflow-x-auto`) agar seluruh rute dapat diakses dengan satu ketukan tanpa memakan tinggi layar.
  - **`overflow-x-clip`** pada `<main>` mencegah scroll horizontal halaman pada lebar `320px–639px`.
  - **Padding bawah `pb-24`** memberi ruang aman agar tombol mengambang `Tanya AI` di sudut kanan bawah tidak menutupi tombol submit atau konten footer.
- **Pengecualian:**
  - `/login` memakai kartu terpusat di atas `#f5f5f7` tanpa sidebar karena pengguna belum masuk.
  - `/consultants` dan `/partners` memakai `WorkspaceShell` dengan `showAccountControls={false}` agar tetap ringan/statis.

### 4.2 Penanganan Input di Mobile & Fokus Komposit
- Seluruh field input utama memakai ukuran font minimal **`16px`** (`text-base`) untuk mencegah auto-zoom di Safari iOS, serta tinggi area sentuh minimal **`44px`**.
- Pada `app/globals.css`, aturan `:where(...):focus-visible` ditempatkan di dalam `@layer base` sehingga input yang dibungkus container kapsul atau ber-prefix (seperti `HomeChatBar`, `GoalEditor`, `ProfileForm`, `LoginForm`) dapat memakai `focus-visible:outline-none`, sementara indikator fokus (`focus-within:border-[var(--focus-ring)] focus-within:ring-2`) tampil rapi mengikuti bentuk pembungkus luarnya tanpa kotak biru ganda.

---

## 5. Komponen UI Bersama & Kelas Semantik

- **`components/ui/WorkspaceShell.tsx`**: kerangka sidebar + top bar mobile + header workspace + footer disclaimer.
- **`components/ui/PageShell.tsx`**, **`PageHeader.tsx`**, **`SectionSurface.tsx`**, **`StatusNotice.tsx`**: primitive presentasional server-compatible (dengan dukungan `role="status"` / `role="alert"` dan `aria-live` pada `StatusNotice`).
- **Kelas komponen di `app/globals.css`:** `.ui-primary-action`, `.ui-secondary-action`, `.ui-icon-action`, `.ui-link-action`, `.ui-field`, `.ui-section-card`, `.ui-data-card`, `.ui-eyebrow`, `.ui-number`, `.ui-hero-title`, `.ui-section-title`, `.ui-card-title`, dan `.ui-status-*`.

---

## 6. Aksesibilitas & Reduced Motion

- Atribut bahasa dokumen disetel ke `lang="id"` di `app/layout.tsx`.
- Tombol pemicu `ChatDrawer` ditempatkan di sudut kanan bawah (`fixed bottom-5 right-5 z-30`) agar tidak bertabrakan dengan header halaman mana pun, dan drawer mendukung penutupan via `Escape` serta kunci scroll body.
- Di bawah `@media (prefers-reduced-motion: reduce)`, seluruh durasi animasi, transisi non-esensial, `scroll-behavior: smooth`, dan transformasi hover/scale dinonaktifkan.

---

## 7. Status Migrasi UI

- **Sudah selesai:** setup pengujian komponen Vitest 4 + jsdom + RTL + `fast-check`, token & kelas global (`app/globals.css`), primitive `components/ui/*`, `WorkspaceShell`, layout root (`lang="id"`), serta penyeragaman halaman Dashboard (`/`), Profil (`/profile`), wrapper Investasi (`/investment`), wrapper Anggaran (`/planner`), Konsultan (`/consultants`), Partner (`/partners`), Upgrade (`/upgrade`), Analitik (`/admin/analytics`), dan Login (`/login`).
- **Tahap lanjutan (lihat `.kiro/specs/apple-inspired-ui-refresh/tasks.md`):** penyelarasan detail internal komponen di dalam wizard Investasi/Planner (stepper, kartu hasil), restyle + *focus trap* / *focus restoration* penuh serta property-based test pada `ChatDrawer`, serta audit aksesibilitas dan smoke test viewport menyeluruh.
