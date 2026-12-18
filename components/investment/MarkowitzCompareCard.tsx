"use client";

import { useMemo, useState } from "react";
import { Cpu, Loader2, Sparkles } from "lucide-react";
import type { AllocationSlice, RiskProfile } from "@/types/finance";
import { computePortfolioVolatility } from "@/lib/investment/monteCarlo";
import type { MarkowitzOptimizationResult } from "@/lib/ml/types";

interface MarkowitzCompareCardProps {
  riskProfile: RiskProfile | string;
  horizonMonths: number;
  ruleComposition: AllocationSlice[];
  ruleAnnualReturn: number;
}

const RISK_FREE_RATE = 0.0475;

function formatPct(decimal: number): string {
  return `${(decimal * 100).toLocaleString("id-ID", { maximumFractionDigits: 1 })}%`;
}

/**
 * MarkowitzCompareCard — memanggil POST /api/ml/optimize-portfolio secara
 * on-demand lalu membandingkan alokasi Rule-Based vs Optimasi Markowitz
 * beserta grafik SVG Efficient Frontier.
 */
export default function MarkowitzCompareCard({
  riskProfile,
  horizonMonths,
  ruleComposition,
  ruleAnnualReturn,
}: MarkowitzCompareCardProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MarkowitzOptimizationResult | null>(null);

  const ruleVolatility = useMemo(
    () => computePortfolioVolatility(ruleComposition),
    [ruleComposition],
  );
  const ruleSharpe =
    ruleVolatility > 1e-6
      ? (ruleAnnualReturn - RISK_FREE_RATE) / ruleVolatility
      : 0;

  async function handleCompare() {
    if (loading) return;
    setLoading(true);
    setError(null);
    try {
      const normalizedProfile =
        riskProfile === "Konservatif" ||
        riskProfile === "Moderat" ||
        riskProfile === "Agresif"
          ? riskProfile
          : "Moderat";
      const res = await fetch("/api/ml/optimize-portfolio", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          riskProfile: normalizedProfile,
          horizonMonths,
        }),
      });
      if (!res.ok) {
        let msg = "Gagal menjalankan optimasi Markowitz.";
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch {
          /* abaikan */
        }
        setError(msg);
        return;
      }
      const data = (await res.json()) as MarkowitzOptimizationResult;
      setResult(data);
    } catch {
      setError("Gagal terhubung ke layanan optimasi portofolio.");
    } finally {
      setLoading(false);
    }
  }

  const frontierChart = useMemo(() => {
    if (!result || result.efficientFrontier.length === 0) return null;
    const pts = result.efficientFrontier;
    const allVols = [
      ...pts.map((p) => p.volatility),
      ruleVolatility,
      result.volatility,
    ];
    const allRets = [
      ...pts.map((p) => p.expectedReturn),
      ruleAnnualReturn,
      result.expectedReturn,
    ];
    const minV = Math.min(...allVols) * 0.9;
    const maxV = Math.max(...allVols, minV + 0.02) * 1.05;
    const minR = Math.min(...allRets) * 0.9;
    const maxR = Math.max(...allRets, minR + 0.01) * 1.05;

    const w = 480;
    const h = 150;
    const padX = 24;
    const padY = 18;
    const xOf = (v: number) =>
      padX + ((v - minV) / Math.max(1e-4, maxV - minV)) * (w - padX * 2);
    const yOf = (r: number) =>
      h - padY - ((r - minR) / Math.max(1e-4, maxR - minR)) * (h - padY * 2);

    const polyline = pts
      .map((p) => `${xOf(p.volatility).toFixed(1)},${yOf(p.expectedReturn).toFixed(1)}`)
      .join(" ");

    return {
      w,
      h,
      polyline,
      rulePt: { x: xOf(ruleVolatility), y: yOf(ruleAnnualReturn) },
      optPt: { x: xOf(result.volatility), y: yOf(result.expectedReturn) },
    };
  }, [result, ruleVolatility, ruleAnnualReturn]);

  return (
    <section
      aria-label="Perbandingan optimasi Markowitz"
      className="flex flex-col gap-4 rounded-[28px] border border-[var(--hairline)] bg-[var(--gallery-white)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs font-medium text-[var(--slate)]">
            <Cpu aria-hidden="true" className="h-3.5 w-3.5" />
            Quantitative Portfolio Optimizer (Mean-Variance)
          </div>
          <h3 className="mt-1 text-base font-semibold text-[var(--ink)]">
            Rule-Based vs Markowitz Efficient Frontier
          </h3>
        </div>

        {!result && (
          <button
            type="button"
            onClick={handleCompare}
            disabled={loading}
            className="ui-secondary-action"
          >
            {loading ? (
              <>
                <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                Mengoptimasi...
              </>
            ) : (
              <>
                <Sparkles aria-hidden="true" className="h-4 w-4" />
                Bandingkan dengan Markowitz
              </>
            )}
          </button>
        )}
      </div>

      {error && (
        <p role="alert" className="ui-status-danger">
          {error}
        </p>
      )}

      {result && (
        <div className="flex flex-col gap-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--slate)]">
            <span className="rounded-full border border-[var(--hairline)] bg-[var(--studio-mist)] px-2.5 py-0.5 font-medium text-[var(--ink)]">
              Engine: {result.source === "python-ml-service" ? "Python FastAPI + SciPy" : "Fallback Deterministik"}
            </span>
            {result.cached && <span>· Cache Redis aktif</span>}
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="rounded-[20px] bg-[var(--studio-mist)] p-4">
              <div className="text-xs font-semibold text-[var(--slate)]">
                Alokasi Rule-Based (Aktif)
              </div>
              <div className="mt-2 flex gap-4 text-xs tabular-nums">
                <span>Return: <strong className="text-[var(--ink)]">{formatPct(ruleAnnualReturn)}</strong></span>
                <span>Vol: <strong className="text-[var(--ink)]">{formatPct(ruleVolatility)}</strong></span>
                <span>Sharpe: <strong className="text-[var(--ink)]">{ruleSharpe.toFixed(2)}</strong></span>
              </div>
              <p className="mt-2 text-xs text-[var(--slate)]">
                {ruleComposition.map((s) => `${s.instrument} ${s.percentage}%`).join(" · ")}
              </p>
            </div>

            <div className="rounded-[20px] border border-[var(--info-border)] bg-[var(--accent-soft)]/50 p-4">
              <div className="text-xs font-semibold text-[var(--accent-link)]">
                Optimasi Markowitz (Sharpe / Mean-Variance)
              </div>
              <div className="mt-2 flex gap-4 text-xs tabular-nums">
                <span>Return: <strong className="text-[var(--ink)]">{formatPct(result.expectedReturn)}</strong></span>
                <span>Vol: <strong className="text-[var(--ink)]">{formatPct(result.volatility)}</strong></span>
                <span>Sharpe: <strong className="text-[var(--ink)]">{result.sharpeRatio.toFixed(2)}</strong></span>
              </div>
              <p className="mt-2 text-xs text-[var(--ink)]">
                {result.composition.map((s) => `${s.instrument} ${s.percentage}%`).join(" · ")}
              </p>
            </div>
          </div>

          {frontierChart && (
            <div className="rounded-[20px] bg-[var(--studio-mist)] p-3">
              <svg
                viewBox={`0 0 ${frontierChart.w} ${frontierChart.h}`}
                role="img"
                aria-label="Grafik perbandingan Efficient Frontier Markowitz vs Rule-Based"
                className="h-auto w-full"
              >
                <polyline
                  fill="none"
                  stroke="var(--slate)"
                  strokeWidth={2}
                  points={frontierChart.polyline}
                />
                <circle
                  cx={frontierChart.rulePt.x}
                  cy={frontierChart.rulePt.y}
                  r={5}
                  fill="var(--ink)"
                />
                <circle
                  cx={frontierChart.optPt.x}
                  cy={frontierChart.optPt.y}
                  r={6}
                  fill="var(--accent)"
                />
              </svg>
              <div className="mt-1.5 flex flex-wrap gap-4 text-[11px] text-[var(--slate)]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--ink)]" />
                  Rule-Based
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[var(--accent)]" />
                  Markowitz Optimal
                </span>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
