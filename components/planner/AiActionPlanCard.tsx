"use client";

import { useState } from "react";
import {
  AlertCircle,
  Bot,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  Target,
} from "lucide-react";
import type {
  ActionPriority,
  ActionTimeframe,
  AiActionPlanInput,
  AiActionPlanResponse,
} from "@/types/aiActionPlan";

interface AiActionPlanCardProps {
  input: AiActionPlanInput;
}

type ViewState = "idle" | "loading" | "success" | "error";

const TIMEFRAME_LABELS: Record<ActionTimeframe, string> = {
  "30_days": "30 hari pertama",
  "90_days": "Dalam 90 hari",
  "365_days": "Dalam 1 tahun",
};

const TIMEFRAME_ORDER: ActionTimeframe[] = ["30_days", "90_days", "365_days"];

const PRIORITY_LABELS: Record<ActionPriority, string> = {
  high: "Prioritas tinggi",
  medium: "Prioritas sedang",
  low: "Prioritas rendah",
};

const PRIORITY_CLASSES: Record<ActionPriority, string> = {
  high: "border-red-200 bg-red-50 text-red-700",
  medium: "border-amber-200 bg-amber-50 text-amber-700",
  low: "border-green-200 bg-green-50 text-green-700",
};

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

/**
 * AI Action Plan dibuat on-demand agar biaya model terkendali. Angka tetap
 * berasal dari calculation engine server; model hanya menyusun narasi.
 */
export default function AiActionPlanCard({ input }: AiActionPlanCardProps) {
  const [viewState, setViewState] = useState<ViewState>("idle");
  const [response, setResponse] = useState<AiActionPlanResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generatePlan() {
    setViewState("loading");
    setResponse(null);
    setError(null);

    try {
      const res = await fetch("/api/ai/action-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!res.ok) {
        let message = "AI Action Plan belum dapat dibuat. Coba lagi sebentar.";
        try {
          const data = await res.json();
          if (typeof data?.error === "string") message = data.error;
        } catch {
          // Body non-JSON: gunakan pesan aman di atas.
        }
        setError(message);
        setViewState("error");
        return;
      }

      const data = (await res.json()) as AiActionPlanResponse;
      setResponse(data);
      setViewState("success");
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda.");
      setViewState("error");
    }
  }

  return (
    <section className="flex flex-col gap-4 rounded-2xl border border-border bg-surface p-5 shadow-[0_2px_20px_rgba(0,0,0,0.04)] sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent-soft text-[var(--accent)]">
            <Bot className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-semibold text-foreground">AI Action Plan</h2>
            <p className="mt-1 max-w-xl text-sm leading-relaxed text-muted">
              Ubah hasil perhitungan Planner menjadi langkah 30, 90, dan 365 hari.
              AI hanya menjelaskan angka yang sudah dihitung sistem.
            </p>
          </div>
        </div>

        {(viewState === "idle" || viewState === "error") && (
          <button
            type="button"
            onClick={generatePlan}
            className="flex h-10 shrink-0 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 text-sm font-medium text-white transition-all hover:brightness-110"
          >
            {viewState === "error" ? (
              <RefreshCw className="h-4 w-4" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {viewState === "error" ? "Coba lagi" : "Buat action plan"}
          </button>
        )}
      </div>

      {viewState === "idle" && (
        <div className="flex items-start gap-2.5 rounded-xl border border-border bg-background px-4 py-3.5">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent)]" />
          <p className="text-xs leading-relaxed text-muted">
            Action plan dibuat hanya setelah Anda menekan tombol. Satu pembuatan
            menggunakan satu kuota AI harian.
          </p>
        </div>
      )}

      {viewState === "loading" && (
        <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-border bg-background px-5 py-10 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-[var(--accent)]" />
          <div>
            <p className="text-sm font-medium text-foreground">Menyusun action plan...</p>
            <p className="mt-1 text-xs text-muted">Angka sedang diverifikasi oleh calculation engine.</p>
          </div>
        </div>
      )}

      {viewState === "error" && error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3.5">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="text-sm text-red-700">{error}</p>
        </div>
      )}

      {viewState === "success" && response && (
        <div className="flex flex-col gap-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-border bg-background p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <ClipboardCheck className="h-3.5 w-3.5" />
                Ringkasan
              </span>
              <p className="mt-2 text-sm leading-relaxed text-foreground">
                {response.plan.summary}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-accent-soft p-4">
              <span className="flex items-center gap-1.5 text-xs font-medium text-muted">
                <Target className="h-3.5 w-3.5" />
                Fokus utama
              </span>
              <p className="mt-2 text-sm font-medium leading-relaxed text-foreground">
                {response.plan.primaryFocus}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3.5">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-green-600" />
              <div>
                <p className="text-xs font-medium text-green-800">Angka diverifikasi sistem</p>
                <p className="mt-1 text-xs leading-relaxed text-green-700">
                  Kebutuhan tabungan {formatRupiah(response.grounding.monthlySavingRequired)}/bulan
                  selama {response.grounding.horizonMonths.toLocaleString("id-ID")} bulan.
                  Status kelayakan: {response.grounding.feasibility}.
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-4">
            {TIMEFRAME_ORDER.map((timeframe) => {
              const actions = response.plan.actions.filter(
                (item) => item.timeframe === timeframe,
              );
              if (actions.length === 0) return null;
              return (
                <div key={timeframe} className="flex flex-col gap-2.5">
                  <h3 className="text-sm font-semibold text-foreground">
                    {TIMEFRAME_LABELS[timeframe]}
                  </h3>
                  {actions.map((item, index) => (
                    <article
                      key={`${timeframe}-${index}`}
                      className="rounded-xl border border-border bg-background p-4"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <p className="text-sm font-medium leading-relaxed text-foreground">
                          {item.action}
                        </p>
                        <span
                          className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] font-medium ${PRIORITY_CLASSES[item.priority]}`}
                        >
                          {PRIORITY_LABELS[item.priority]}
                        </span>
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted">{item.reason}</p>
                    </article>
                  ))}
                </div>
              );
            })}
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-xl border border-amber-200 bg-amber-50 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-amber-800">
                Risiko yang dipantau
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-amber-800">
                {response.plan.risks.map((risk, index) => (
                  <li key={index}>{risk}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-xl border border-border bg-background p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
                Asumsi
              </h3>
              <ul className="mt-2 list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-muted">
                {response.plan.assumptions.map((assumption, index) => (
                  <li key={index}>{assumption}</li>
                ))}
              </ul>
            </div>
          </div>

          <button
            type="button"
            onClick={generatePlan}
            className="flex h-10 items-center justify-center gap-2 self-start rounded-xl border border-border bg-background px-4 text-sm font-medium text-muted transition-colors hover:text-foreground"
          >
            <RefreshCw className="h-4 w-4" />
            Buat ulang
          </button>
        </div>
      )}

      <p className="border-t border-border pt-4 text-xs leading-relaxed text-muted">
        AI Action Plan bersifat edukatif dan bukan nasihat keuangan tersertifikasi.
        Verifikasi kembali tindakan dengan kondisi aktual Anda sebelum mengambil keputusan.
      </p>
    </section>
  );
}
