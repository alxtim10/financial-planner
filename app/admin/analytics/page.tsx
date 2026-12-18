import { redirect } from "next/navigation";
import {
  MessageCircle,
  Users,
  UserRound,
  Handshake,
} from "lucide-react";
import { prisma } from "@/lib/db";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro } from "@/lib/billing/plan";
import {
  computeFunnel,
  formatPercent,
  type FunnelEventRow,
} from "@/lib/analytics/funnel";

// Membaca event dari DB saat request → render dinamis (jangan prerender).
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Analitik Funnel — Tabungin",
  description: "Dashboard analitik funnel (pemilik produk).",
};

/**
 * Dashboard analitik funnel (pemilik produk). Agregasi lintas SEMUA pengguna.
 * Gate: wajib login + `isAdmin` (ADMIN_USERNAME, atau semua user login saat demo).
 */
export default async function AnalyticsDashboardPage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!isAdmin(user?.username)) redirect("/");
  const pro = isPro(user?.plan);

  // Ambil baris event minimal (userId + event). Volume demo kecil → agregasi
  // di memori via pure function. Bila besar, ganti ke COUNT(DISTINCT) SQL.
  const rows = (await prisma.analyticsEvent.findMany({
    select: { userId: true, event: true },
  })) as FunnelEventRow[];

  const report = computeFunnel(rows);

  return (
    <WorkspaceShell
      activePath="/admin/analytics"
      width="wide"
      pro={pro}
      admin={true}
      title="Funnel Pengguna"
      description="Pengguna unik di tiap tahap dan konversi antar tahap, diagregasi dari seluruh pengguna."
      footerDisclaimer="Data agregat lintas pengguna. Dashboard khusus pemilik produk."
    >
      <div className="flex flex-col gap-5">
        {/* Ringkasan atas */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <SummaryCard
            icon={Users}
            label="Total pengguna (ada event)"
            value={report.totalUsers.toLocaleString("id-ID")}
          />
          <SummaryCard
            icon={UserRound}
            label="Minta konsultasi (lead)"
            value={report.intent.consultantBookingUsers.toLocaleString("id-ID")}
          />
          <SummaryCard
            icon={MessageCircle}
            label="Buka chat AI"
            value={report.intent.chatOpenedUsers.toLocaleString("id-ID")}
          />
          <SummaryCard
            icon={Handshake}
            label="Klik tawaran partner"
            value={report.intent.partnerPlacementUsers.toLocaleString("id-ID")}
          />
        </section>

        {/* Funnel inti */}
        <section
          aria-label="Tahap funnel"
          className="flex flex-col gap-4 rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none sm:p-7"
        >
          <h2 className="text-base font-semibold text-[var(--ink)]">Tahap funnel</h2>
          <ol className="flex flex-col gap-3.5">
            {report.stages.map((stage) => {
              // Lebar bar relatif terhadap tahap pertama (profil).
              const base = report.stages[0]?.uniqueUsers || 0;
              const widthPct =
                base > 0 ? Math.max(4, Math.round((stage.uniqueUsers / base) * 100)) : 0;
              return (
                <li key={stage.event} className="flex flex-col gap-1.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span className="text-sm font-medium text-[var(--ink)]">
                      {stage.label}
                    </span>
                    <span className="text-sm text-[var(--slate)]">
                      <span className="font-semibold text-[var(--ink)] tabular-nums">
                        {stage.uniqueUsers.toLocaleString("id-ID")}
                      </span>{" "}
                      pengguna
                      {stage.conversionFromPrev !== null && (
                        <span className="ml-2 text-xs">
                          (konversi {formatPercent(stage.conversionFromPrev)})
                        </span>
                      )}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--control-gray)]">
                    <div
                      className="h-full rounded-full bg-[var(--accent)] transition-all"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
          <p className="text-xs text-[var(--slate)]">
            Cabang anggaran: {report.intent.budgetComputedUsers.toLocaleString("id-ID")}{" "}
            pengguna menghitung rencana anggaran (Planner).
          </p>
        </section>

        {/* Total kejadian per event */}
        <section
          aria-label="Total kejadian per event"
          className="rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none sm:p-7"
        >
          <h2 className="mb-3 text-base font-semibold text-[var(--ink)]">
            Total kejadian per event
          </h2>
          <dl className="flex flex-col divide-y divide-[var(--hairline)]/60">
            {Object.entries(report.totalsByEvent).map(([event, count]) => (
              <div key={event} className="flex items-center justify-between gap-2 py-2.5">
                <dt className="font-mono text-xs text-[var(--slate)]">{event}</dt>
                <dd className="text-sm font-semibold tabular-nums text-[var(--ink)]">
                  {count.toLocaleString("id-ID")}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </WorkspaceShell>
  );
}

/** Kartu ringkasan angka tunggal. */
function SummaryCard({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof Users;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center gap-3 rounded-[28px] bg-[var(--gallery-white)] p-5 shadow-none">
      <span
        aria-hidden="true"
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--studio-mist)] text-[var(--ink)]"
      >
        <Icon className="h-4 w-4" />
      </span>
      <div className="min-w-0">
        <div className="text-xs text-[var(--slate)]">{label}</div>
        <div className="truncate text-lg font-semibold tabular-nums text-[var(--ink)]">
          {value}
        </div>
      </div>
    </div>
  );
}
