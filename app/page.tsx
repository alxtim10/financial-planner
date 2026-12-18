import Link from "next/link";
import { redirect } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  ChevronRight,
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
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import GoalsListCard from "@/components/goal/GoalsListCard";
import EmergencyFundCard from "@/components/profile/EmergencyFundCard";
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
    <WorkspaceShell
      activePath="/"
      width="wide"
      pro={pro}
      admin={admin}
      title="Ringkasan Keuangan"
      description="Pantau kondisi finansial, tujuan tabungan, dan langkah investasi dalam satu ruang kerja."
      actions={
        hasProfile ? (
          <Link href="/investment" className="ui-primary-action w-full sm:w-auto">
            Lanjut ke Investasi
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        ) : (
          <Link href="/profile" className="ui-primary-action w-full sm:w-auto">
            Isi Profil Finansial
            <ArrowRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        )
      }
    >
      {/* Bar Asisten AI gaya Spotlight */}
      <HomeChatBar />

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
              <Link href="/investment" className="ui-primary-action w-full shrink-0 sm:w-auto">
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
    </WorkspaceShell>
  );
}
