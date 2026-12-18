import { redirect } from "next/navigation";
import {
  Activity,
  Cpu,
  MessageCircle,
  ShieldCheck,
  Users,
  UserRound,
  Handshake,
  Wrench,
} from "lucide-react";
import { prisma } from "@/lib/db";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro } from "@/lib/billing/plan";
import { computeAiTelemetry } from "@/lib/ai/telemetry";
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

  // Ambil baris event minimal + metadata untuk agregasi funnel & telemetri AI.
  const rows = (await prisma.analyticsEvent.findMany({
    select: { userId: true, event: true, metadata: true },
  })) as Array<FunnelEventRow & { metadata: unknown }>;

  const report = computeFunnel(rows);
  const aiMetrics = computeAiTelemetry(rows);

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

        {/* AI Observability & Guardrails */}
        <section
          aria-label="Observabilitas AI dan Guardrail"
          className="flex flex-col gap-4 rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                AI Observability &amp; Guardrails
              </h2>
              <p className="mt-0.5 text-xs text-[var(--slate)]">
                Telemetri panggilan Gemini dari /api/chat (tool calling) dan /api/ai/action-plan.
              </p>
            </div>
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--studio-mist)] px-3 py-1 text-xs font-medium text-[var(--ink)] tabular-nums">
              {aiMetrics.totalCalls.toLocaleString("id-ID")} panggilan tercatat
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[20px] bg-[var(--studio-mist)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--slate)]">
                <Activity className="h-3.5 w-3.5" aria-hidden="true" />
                Latensi P50 / P95
              </div>
              <div className="mt-2 text-lg font-semibold tabular-nums text-[var(--ink)]">
                {aiMetrics.latencyP50Ms} ms / {aiMetrics.latencyP95Ms} ms
              </div>
              <div className="mt-1 text-[11px] text-[var(--slate)]">
                Chat: {aiMetrics.chatCalls} · Action Plan: {aiMetrics.actionPlanCalls}
              </div>
            </div>

            <div className="rounded-[20px] bg-[var(--studio-mist)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--slate)]">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Guardrail Pass Rate
              </div>
              <div className="mt-2 text-lg font-semibold tabular-nums text-[var(--ink)]">
                {formatPercent(aiMetrics.validationPassRate)}
              </div>
              <div className="mt-1 text-[11px] text-[var(--slate)] tabular-nums">
                Self-repair pass: {formatPercent(aiMetrics.repairRate)}
              </div>
            </div>

            <div className="rounded-[20px] bg-[var(--studio-mist)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--slate)]">
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                Chat Tool Calling
              </div>
              <div className="mt-2 text-lg font-semibold tabular-nums text-[var(--ink)]">
                {formatPercent(aiMetrics.toolUsageRate)}
              </div>
              <div className="mt-1 text-[11px] text-[var(--slate)]">
                Sesi chat memakai mesin hitung
              </div>
            </div>

            <div className="rounded-[20px] bg-[var(--studio-mist)] p-4">
              <div className="flex items-center gap-1.5 text-xs text-[var(--slate)]">
                <Cpu className="h-3.5 w-3.5" aria-hidden="true" />
                Token &amp; Estimasi Biaya
              </div>
              <div className="mt-2 text-lg font-semibold tabular-nums text-[var(--ink)]">
                {(aiMetrics.totalInputTokens + aiMetrics.totalOutputTokens).toLocaleString("id-ID")} tok
              </div>
              <div className="mt-1 text-[11px] text-[var(--slate)] tabular-nums">
                Rata-rata {aiMetrics.avgTokensPerCall.toLocaleString("id-ID")} tok · ~${aiMetrics.estimatedCostUsd.toFixed(4)}
              </div>
            </div>
          </div>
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
