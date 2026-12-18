import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BarChart3,
  ChevronRight,
  LayoutDashboard,
  LineChart,
  PieChart,
  Store,
  UserRound,
  Users,
} from "lucide-react";
import LogoutButton from "@/components/auth/LogoutButton";

export type WorkspacePath =
  | "/"
  | "/profile"
  | "/investment"
  | "/planner"
  | "/consultants"
  | "/partners"
  | "/upgrade"
  | "/admin/analytics";

export interface WorkspaceShellProps {
  /** Rute aktif untuk menandai menu sidebar & nav strip mobile. */
  activePath: WorkspacePath;
  /** Judul utama halaman di area kerja. */
  title: ReactNode;
  /** Penjelasan singkat 1 baris di bawah judul. */
  description?: ReactNode;
  /** Aksi opsional di sisi kanan header area kerja. */
  actions?: ReactNode;
  /** Status paket Pro pengguna. */
  pro?: boolean;
  /** Tampilkan menu analitik khusus pemilik produk. */
  admin?: boolean;
  /** Tampilkan tombol Upgrade/Pro dan Keluar (matikan pada halaman statis). */
  showAccountControls?: boolean;
  /** Lebar maksimal area konten. */
  width?: "compact" | "standard" | "wide";
  /** Teks disclaimer pada footer area kerja. */
  footerDisclaimer?: string;
  children: ReactNode;
}

const WIDTH_CLASSES: Record<NonNullable<WorkspaceShellProps["width"]>, string> = {
  compact: "max-w-[760px]",
  standard: "max-w-[960px]",
  wide: "max-w-[1080px]",
};

/**
 * WorkspaceShell — kerangka semi-CMS bergaya Apple yang dipakai bersama oleh
 * seluruh halaman pengguna akhir dan admin.
 *
 * - Desktop (`lg+`): sidebar kiri tetap (248px) + area kerja Studio Mist.
 * - Mobile/tablet (`<lg`): top bar sticky + strip navigasi cepat horizontal.
 */
export default function WorkspaceShell({
  activePath,
  title,
  description,
  actions,
  pro = false,
  admin = false,
  showAccountControls = true,
  width = "wide",
  footerDisclaimer = "Simulasi edukatif, bukan nasihat keuangan tersertifikasi.",
  children,
}: WorkspaceShellProps) {
  const navItems: Array<{
    href: WorkspacePath;
    label: string;
    mobileLabel: string;
    icon: typeof LayoutDashboard;
  }> = [
    { href: "/", label: "Ringkasan", mobileLabel: "Ringkasan", icon: LayoutDashboard },
    { href: "/profile", label: "Profil Finansial", mobileLabel: "Profil", icon: UserRound },
    { href: "/investment", label: "Investasi", mobileLabel: "Investasi", icon: LineChart },
    { href: "/planner", label: "Anggaran", mobileLabel: "Anggaran", icon: PieChart },
    { href: "/consultants", label: "Konsultan", mobileLabel: "Konsultan", icon: Users },
    { href: "/partners", label: "Partner", mobileLabel: "Partner", icon: Store },
    ...(admin
      ? [
          {
            href: "/admin/analytics" as const,
            label: "Analitik Funnel",
            mobileLabel: "Analitik",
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
            className="inline-flex items-center gap-2 text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink)]"
          >
            <Image
              src="/logo-mark.png"
              alt=""
              width={28}
              height={28}
              className="h-7 w-7 shrink-0 object-contain"
            />
            Tabungin
          </Link>
          {showAccountControls && pro && (
            <span className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--studio-mist)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
              Pro
            </span>
          )}
        </div>

        <nav
          aria-label="Navigasi utama Tabungin"
          className="mt-6 flex flex-1 flex-col gap-1"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 text-sm transition-colors ${
                  isActive
                    ? "bg-[var(--studio-mist)] font-semibold text-[var(--ink)]"
                    : "font-medium text-[var(--slate)] hover:bg-[var(--studio-mist)] hover:text-[var(--ink)]"
                }`}
              >
                <Icon aria-hidden="true" className="h-4 w-4 shrink-0" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {showAccountControls && (
          <div className="mt-auto flex flex-col gap-2.5 border-t border-[var(--hairline)] pt-4">
            {!pro && (
              <Link
                href="/upgrade"
                aria-current={activePath === "/upgrade" ? "page" : undefined}
                className="flex items-center justify-between rounded-xl bg-[var(--accent-soft)] px-3 py-2.5 text-xs font-medium text-[var(--accent-link)] transition-colors hover:underline underline-offset-4"
              >
                Upgrade ke Pro
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />
              </Link>
            )}
            <LogoutButton className="inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--hairline)] bg-[var(--gallery-white)] px-3 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--studio-mist)] disabled:cursor-not-allowed disabled:text-[var(--slate)]" />
          </div>
        )}
      </aside>

      {/* ── Top Bar & Nav Strip (Mobile / Tablet) ─────────────── */}
      <header className="sticky top-0 z-20 border-b border-[var(--hairline)] bg-[var(--gallery-white)]/90 backdrop-blur-md lg:hidden">
        <div className="flex h-[52px] items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex items-center gap-2">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[18px] font-semibold tracking-[-0.015em] text-[var(--ink)]"
            >
              <Image
                src="/logo-mark.png"
                alt=""
                width={26}
                height={26}
                className="h-6.5 w-6.5 shrink-0 object-contain"
              />
              Tabungin
            </Link>
            {showAccountControls && pro && (
              <span className="inline-flex items-center rounded-full border border-[var(--hairline)] bg-[var(--studio-mist)] px-2 py-0.5 text-[11px] font-semibold text-[var(--ink)]">
                Pro
              </span>
            )}
          </div>

          {showAccountControls && (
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
          )}
        </div>

        <nav
          aria-label="Navigasi cepat"
          className="flex items-center gap-1.5 overflow-x-auto border-t border-[var(--hairline)]/60 px-4 py-2 text-xs sm:px-6"
        >
          {navItems.map((item) => {
            const isActive = activePath === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={`shrink-0 rounded-full px-3 py-1.5 transition-colors ${
                  isActive
                    ? "bg-[var(--studio-mist)] font-semibold text-[var(--ink)]"
                    : "font-medium text-[var(--slate)] hover:bg-[var(--studio-mist)] hover:text-[var(--ink)]"
                }`}
              >
                {item.mobileLabel}
              </Link>
            );
          })}
        </nav>
      </header>

      {/* ── Area Kerja Utama ──────────────────────────────────── */}
      <main className="min-w-0 flex-1 overflow-x-clip">
        <div
          className={`mx-auto w-full ${WIDTH_CLASSES[width]} px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-8`}
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <h1 className="text-[24px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)] sm:text-[28px]">
                {title}
              </h1>
              {description && (
                <p className="mt-1 max-w-[65ch] text-sm leading-relaxed text-[var(--slate)]">
                  {description}
                </p>
              )}
            </div>

            {actions && <div className="shrink-0">{actions}</div>}
          </div>

          <div className="mt-5">{children}</div>

          <footer className="mt-8 flex flex-col gap-2 border-t border-[var(--hairline)] pt-5 text-xs text-[var(--slate)] sm:flex-row sm:items-center sm:justify-between">
            <p>{footerDisclaimer}</p>
            <span>
              Asisten AI tersedia lewat tombol Tanya AI di sudut kanan bawah.
            </span>
          </footer>
        </div>
      </main>
    </div>
  );
}
