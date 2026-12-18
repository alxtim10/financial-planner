import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
  LayoutDashboard,
  LineChart,
  PieChart,
  UserRound,
  Users,
} from "lucide-react";
import { getLatestProfile } from "@/lib/profileGate";
import { listGoals } from "@/lib/goal";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro } from "@/lib/billing/plan";
import { prisma } from "@/lib/db";
import GoalsListCard from "@/components/goal/GoalsListCard";
import EmergencyFundCard from "@/components/profile/EmergencyFundCard";
import LogoutButton from "@/components/auth/LogoutButton";
import HomeChatBar from "@/components/HomeChatBar";

// Halaman ini membaca Financial_Profile dari DB (Prisma) saat request.
// Paksa render dinamis agar `next build` tidak mencoba melakukan query DB
// saat prerender/static generation (build tidak boleh bergantung pada DB).
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Tabungin — Perencana Keuangan",
  description:
    "Perencana keuangan pribadi: mulai dari profil finansial, tetapkan tujuan, dan dapatkan rekomendasi alokasi investasi.",
};

/** Format nominal ke Rupiah id-ID (mis. 10000 → "Rp 10.000"). */
function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

/**
 * Dashboard aplikasi bergaya workspace semi-CMS ala Apple.
 * Server component yang membaca Financial_Profile dan daftar Goal milik
 * pengguna dari session aktif tanpa mengubah alur bisnis atau kalkulasi.
 */
export default async function Home() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const profile = await getLatestProfile(userId);
  const hasProfile = profile !== null;
  const goals = await listGoals(userId);
  const hasGoals = goals.length > 0;

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const admin = isAdmin(user?.username);
  const pro = isPro(user?.plan);

  const navItems = [
    { href: "/profile", label: "Profil Finansial", icon: UserRound },
    { href: "/investment", label: "Investasi", icon: LineChart },
    { href: "/planner", label: "Anggaran", icon: PieChart },
    { href: "/consultants", label: "Konsultan", icon: Users },
    ...(admin
      ? [{ href: "/admin/analytics", label: "Analitik Funnel", icon: BarChart3 }]
      : []),
  ];

  const moduleRows = [
    {
      href: "/profile",
      title: "Profil Finansial",
      description: "Perbarui pemasukan, pengeluaran, dan tabungan dasar.",
      icon: UserRound,
    },
    {
      href: "/investment",
      title: "Investasi",
      description: "Susun survei risiko dan rekomendasi alokasi aset.",
      icon: LineChart,
    },
    {
      href: "/planner",
      title: "Anggaran",
      description: "Hitung pembagian kebutuhan, keinginan, dan tabungan.",
      icon: PieChart,
    },
    {
      href: "/consultants",
      title: "Konsultan Keuangan",
      description: "Jelajahi profil konsultan dan ajukan sesi diskusi.",
      icon: Users,
    },
    ...(admin
      ? [
          {
            href: "/admin/analytics",
            title: "Analitik Funnel",
            description: "Pantau konversi tahap perencanaan pengguna.",
            icon: BarChart3,
          },
        ]
      : []),
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--studio-mist)] text-[var(--ink)] lg:flex-row">
      {/* ── Sidebar Kiri Tetap (Desktop) ───────────────────────── */}
      <aside className="hidden lg:sticky lg:top-0 lg:flex lg:h-dvh lg:w-[248px] lg:shrink-0 lg:flex-col lg:border-r lg:border-[var(--hairline)] lg:bg-[var(--gallery-white)] lg:px-4 lg:py-5">
        <div className="flex items-center justify-between gap-2 px-2">
          <Link
            href="/"
            className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink)]"
          >
            Tabungin
          </Link>
          {pro && (
            <span className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--studio-mist)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
              Pro
            </span>
          )}
        </div>

        <nav
          aria-label="Navigasi utama Tabungin"
          className="mt-6 flex flex-1 flex-col gap-1"
        >
          <Link
            href="/"
            aria-current="page"
            className="flex min-h-[40px] items-center gap-2.5 rounded-xl bg-[var(--studio-mist)] px-3 text-sm font-semibold text-[var(--ink)]"
          >
            <LayoutDashboard aria-hidden="true" className="h-4 w-4 shrink-0" />
            Ringkasan
          </Link>

          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 text-sm font-medium text-[var(--slate)] transition-colors hover:bg-[var(--studio-mist)] hover:text-[var(--ink)]"
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="mt-auto flex flex-col gap-2.5 border-t border-[var(--hairline)] pt-4">
          {!pro && (
            <Link
              href="/upgrade"
              className="flex items-center justify-between rounded-xl bg-[var(--accent-soft)] px-3 py-2.5 text-xs font-medium text-[var(--accent-link)] transition-colors hover:underline underline-offset-4"
            >
              Upgrade ke Pro
              <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
            </Link>
          )}
          <LogoutButton className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--gallery-white)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--studio-mist)] disabled:cursor-not-allowed disabled:text-[var(--slate)]" />
        </div>
      </aside>

      {/* ── Top Bar Mobile / Tablet ───────────────────────────── */}
      <header className="sticky top-0 z-20 border-b border-[var(--hairline)] bg-[var(--gallery-white)]/90 backdrop-blur-md lg:hidden">
        <div className="flex h-[52px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink)]"
            >
              Tabungin
            </Link>
            {pro && (
              <span className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--studio-mist)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                Pro
              </span>
            )}
          </div>
          <div className="flex items-center gap-2.5">
            {!pro && (
              <Link
                href="/upgrade"
                className="text-xs font-medium text-[var(--accent-link)] hover:underline underline-offset-4"
              >
                Upgrade Pro
              </Link>
            )}
            <LogoutButton />
          </div>
        </div>

        <nav
          aria-label="Navigasi cepat"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--hairline)]/60 px-4 py-2 text-xs sm:px-6"
        >
          <Link
            href="/"
            aria-current="page"
            className="shrink-0 rounded-full bg-[var(--studio-mist)] px-3 py-1.5 font-semibold text-[var(--ink)]"
          >
            Ringkasan
          </Link>
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="shrink-0 rounded-full px-3 py-1.5 font-medium text-[var(--slate)] transition-colors hover:bg-[var(--studio-mist)] hover:text-[var(--ink)]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </header>

      {/* ── Area Kerja Utama Semi-CMS ─────────────────────────── */}
      <main className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1080px] px-4 py-6 pb-24 sm:px-6 lg:px-8 lg:py-8">
          {/* Header Workspace Ringkas */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-[26px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-[30px]">
                Ringkasan Keuangan
              </h1>
              <p className="mt-1 text-sm text-[var(--slate)]">
                Pantau kondisi finansial, tujuan tabungan, dan langkah investasi dalam satu ruang kerja.
              </p>
            </div>

            {hasProfile ? (
              <Link href="/investment" className="ui-primary-action shrink-0 self-start sm:self-auto">
                Lanjut ke Investasi
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            ) : (
              <Link href="/profile" className="ui-primary-action shrink-0 self-start sm:self-auto">
                Isi Profil Finansial
                <ArrowRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            )}
          </div>

          {/* Bar Asisten AI gaya Spotlight */}
          <div className="mt-5">
            <HomeChatBar />
          </div>

          {/* Strip 3 KPI Profil Finansial */}
          <section aria-label="Status profil finansial" className="mt-5">
            {hasProfile ? (
              <>
                <div className="flex items-center justify-between gap-2 px-1">
                  <h2 className="text-xs font-semibold uppercase tracking-[0.04em] text-[var(--slate)]">
                    Profil Finansial
                  </h2>
                  <Link href="/profile" className="ui-link-action text-xs">
                    Perbarui profil
                    <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
                  </Link>
                </div>

                <dl className="mt-2.5 grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-[28px] bg-[var(--gallery-white)] p-5 sm:p-6">
                    <dt className="text-[13px] font-medium text-[var(--slate)]">
                      Pemasukan / bln
                    </dt>
                    <dd className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)] tabular-nums sm:text-[26px]">
                      {formatRupiah(profile.income)}
                    </dd>
                    <p className="mt-1.5 text-xs text-[var(--slate)]">
                      Penghasilan bersih bulanan
                    </p>
                  </div>

                  <div className="rounded-[28px] bg-[var(--gallery-white)] p-5 sm:p-6">
                    <dt className="text-[13px] font-medium text-[var(--slate)]">
                      Pengeluaran / bln
                    </dt>
                    <dd className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)] tabular-nums sm:text-[26px]">
                      {formatRupiah(profile.expense)}
                    </dd>
                    <p className="mt-1.5 text-xs text-[var(--slate)]">
                      Biaya hidup rutin bulanan
                    </p>
                  </div>

                  <div className="rounded-[28px] bg-[var(--gallery-white)] p-5 sm:p-6">
                    <dt className="text-[13px] font-medium text-[var(--slate)]">
                      Tabungan saat ini
                    </dt>
                    <dd className="mt-2 text-2xl font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)] tabular-nums sm:text-[26px]">
                      {formatRupiah(profile.currentSavings)}
                    </dd>
                    <p className="mt-1.5 text-xs text-[var(--slate)]">
                      Dana likuid yang tersedia
                    </p>
                  </div>
                </dl>
              </>
            ) : (
              <div className="rounded-[28px] bg-[var(--gallery-white)] p-6 sm:p-7">
                <h2 className="text-lg font-semibold text-[var(--ink)]">
                  Mulai dari profil finansial Anda
                </h2>
                <p className="mt-2 max-w-[62ch] text-sm leading-relaxed text-[var(--slate)]">
                  Anda belum mengisi profil finansial. Lengkapi pemasukan,
                  pengeluaran, dan tabungan saat ini terlebih dahulu — langkah
                  ini wajib sebelum masuk ke perencanaan investasi.
                </p>
                <div className="mt-4">
                  <Link href="/profile" className="ui-primary-action">
                    Isi profil finansial
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            )}
          </section>

          {/* Grid Workspace 2 Kolom */}
          <div className="mt-5 grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            {/* Kolom Utama Kiri: Tujuan + CTA Investasi */}
            <div className="flex flex-col gap-5 xl:col-span-7">
              <GoalsListCard
                goals={goals.map((g) => ({
                  id: g.id,
                  name: g.name,
                  targetAmount: g.targetAmount,
                  horizonMonths: g.horizonMonths,
                }))}
              />

              {hasProfile && (
                <div className="flex flex-col gap-4 rounded-[28px] bg-[var(--gallery-white)] p-6 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <h2 className="text-base font-semibold text-[var(--ink)]">
                      Lanjutkan ke alokasi investasi
                    </h2>
                    <p className="mt-1 text-sm text-[var(--slate)]">
                      {hasGoals
                        ? "Pilih satu, beberapa, atau semua tujuan di atas saat menyusun portofolio."
                        : "Belum ada tujuan — Anda tetap bisa mengisinya manual di halaman investasi."}
                    </p>
                  </div>
                  <Link href="/investment" className="ui-primary-action shrink-0">
                    Lanjut ke perencanaan investasi
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </div>
              )}
            </div>

            {/* Kolom Kanan: Dana Darurat + Daftar Modul */}
            <div className="flex flex-col gap-5 xl:col-span-5">
              {hasProfile && (
                <EmergencyFundCard
                  currentSavings={profile.currentSavings}
                  expense={profile.expense}
                  surface="white"
                  className=""
                />
              )}

              <section
                aria-label="Navigasi"
                className="rounded-[28px] bg-[var(--gallery-white)] p-6"
              >
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Modul Perencanaan
                </h2>
                <ul className="mt-3 divide-y divide-[var(--hairline)]/60">
                  {moduleRows.map((mod) => {
                    const Icon = mod.icon;
                    return (
                      <li key={mod.href}>
                        <Link
                          href={mod.href}
                          className="group flex items-center justify-between gap-3 py-3 transition-colors first:pt-1 last:pb-1"
                        >
                          <div className="flex min-w-0 items-start gap-3">
                            <Icon
                              aria-hidden="true"
                              className="mt-0.5 h-4 w-4 shrink-0 text-[var(--ink)]"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-medium text-[var(--ink)] group-hover:text-[var(--accent-link)]">
                                {mod.title}
                              </p>
                              <p className="truncate text-xs text-[var(--slate)]">
                                {mod.description}
                              </p>
                            </div>
                          </div>
                          <ChevronRight
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 text-[var(--slate)] transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--accent-link)]"
                          />
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              </section>
            </div>
          </div>

          <footer className="mt-8 flex flex-col gap-2 border-t border-[var(--hairline)] pt-5 text-xs text-[var(--slate)] sm:flex-row sm:items-center sm:justify-between">
            <p>Simulasi edukatif, bukan nasihat keuangan tersertifikasi.</p>
            <span>
              Asisten AI tersedia lewat tombol Tanya AI di sudut kanan bawah.
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
