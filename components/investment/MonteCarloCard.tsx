"use client";

import { useMemo, useState } from "react";
import { Activity, RotateCcw, SlidersHorizontal } from "lucide-react";
import type { AllocationSlice } from "@/types/finance";
import { runMonteCarloSimulation } from "@/lib/investment/monteCarlo";

interface MonteCarloCardProps {
  targetAmount: number;
  horizonMonths: number;
  presentValue: number;
  monthlyContribution: number;
  annualReturn: number;
  composition: AllocationSlice[];
}

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

function formatCompactRupiah(value: number): string {
  if (value >= 1_000_000_000) {
    return `Rp ${(value / 1_000_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} M`;
  }
  if (value >= 1_000_000) {
    return `Rp ${(value / 1_000_000).toLocaleString("id-ID", { maximumFractionDigits: 1 })} jt`;
  }
  return formatRupiah(value);
}

/**
 * MonteCarloCard — simulasi stokastik 1.000 jalur pasar beserta grafik Fan Chart
 * P10/P50/P90 dan slider What-If interaktif langsung di klien.
 */
export default function MonteCarloCard({
  targetAmount,
  horizonMonths,
  presentValue,
  monthlyContribution,
  annualReturn,
  composition,
}: MonteCarloCardProps) {
  const baseMonthly = Math.max(0, Math.round(monthlyContribution));
  const [simMonthly, setSimMonthly] = useState(baseMonthly);
  const [simHorizon, setSimHorizon] = useState(horizonMonths);

  const isModified = simMonthly !== baseMonthly || simHorizon !== horizonMonths;

  const minMonthly =
    baseMonthly > 0
      ? Math.max(0, Math.round((baseMonthly * 0.5) / 100_000) * 100_000)
      : 0;
  const maxMonthly =
    baseMonthly > 0
      ? Math.max(minMonthly + 500_000, Math.round((baseMonthly * 2) / 100_000) * 100_000)
      : Math.max(1_000_000, Math.round(targetAmount / Math.max(1, horizonMonths)));

  const minHorizon = Math.max(6, horizonMonths - 24);
  const maxHorizon = Math.max(minHorizon + 12, horizonMonths + 36);

  const simulation = useMemo(
    () =>
      runMonteCarloSimulation({
        presentValue: Math.max(0, presentValue),
        monthlyContribution: simMonthly,
        targetAmount,
        horizonMonths: simHorizon,
        annualReturn,
        composition,
        iterations: 1000,
        seed: 42,
      }),
    [presentValue, simMonthly, targetAmount, simHorizon, annualReturn, composition],
  );

  const probPct = Math.round(simulation.successProbability * 100);
  const volPct = (simulation.portfolioVolatility * 100).toLocaleString("id-ID", {
    maximumFractionDigits: 1,
  });

  const badgeStyle =
    probPct >= 75
      ? "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-fg)]"
      : probPct >= 50
        ? "border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)]"
        : "border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)]";
  const badgeLabel =
    probPct >= 75 ? "Peluang tinggi" : probPct >= 50 ? "Peluang moderat" : "Perlu penyesuaian";

  // Hitung koordinat SVG Fan Chart (640 x 220).
  const chart = useMemo(() => {
    const padLeft = 16;
    const padRight = 16;
    const padTop = 18;
    const padBottom = 28;
    const width = 640;
    const height = 220;
    const plotW = width - padLeft - padRight;
    const plotH = height - padTop - padBottom;

    const pts = simulation.timeline;
    const maxVal = Math.max(
      targetAmount,
      ...pts.map((p) => p.p90),
      1,
    ) * 1.06;

    const xOf = (month: number) =>
      padLeft + (simHorizon > 0 ? (month / simHorizon) * plotW : 0);
    const yOf = (val: number) =>
      padTop + plotH - (Math.max(0, val) / maxVal) * plotH;

    const upper = pts.map((p) => `${xOf(p.month).toFixed(1)},${yOf(p.p90).toFixed(1)}`);
    const lower = [...pts]
      .reverse()
      .map((p) => `${xOf(p.month).toFixed(1)},${yOf(p.p10).toFixed(1)}`);
    const bandPolygon = [...upper, ...lower].join(" ");

    const medianLine = pts
      .map((p) => `${xOf(p.month).toFixed(1)},${yOf(p.p50).toFixed(1)}`)
      .join(" ");
    const contribLine = pts
      .map((p) => `${xOf(p.month).toFixed(1)},${yOf(p.contributed).toFixed(1)}`)
      .join(" ");

    const targetY = yOf(targetAmount);

    return { width, height, padLeft, padRight, padBottom, bandPolygon, medianLine, contribLine, targetY };
  }, [simulation.timeline, simHorizon, targetAmount]);

  return (
    <section
      aria-label="Simulasi probabilitas Monte Carlo"
      className="flex flex-col gap-5 rounded-[28px] border border-[var(--hairline)] bg-[var(--gallery-white)] p-5 sm:p-6"
    >
      {/* Header probabilitas */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-[var(--slate)]">
            <Activity aria-hidden="true" className="h-3.5 w-3.5" />
            Simulasi Monte Carlo ({simulation.iterations.toLocaleString("id-ID")} jalur · volatilitas ±{volPct}%/thn)
          </div>
          <div className="mt-1.5 flex items-baseline gap-2.5">
            <span className="text-[32px] font-semibold leading-none tracking-[-0.02em] text-[var(--ink)] tabular-nums">
              {probPct}%
            </span>
            <span className="text-sm text-[var(--slate)]">
              peluang mencapai {formatCompactRupiah(targetAmount)}
            </span>
          </div>
        </div>

        <span className={`rounded-full border px-3 py-1 text-xs font-semibold ${badgeStyle}`}>
          {badgeLabel}
        </span>
      </div>

      {/* Fan Chart SVG */}
      <div className="rounded-[20px] bg-[var(--studio-mist)] p-3 sm:p-4">
        <svg
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          role="img"
          aria-label={`Grafik proyeksi Monte Carlo P10 hingga P90 selama ${simHorizon} bulan`}
          className="h-auto w-full overflow-visible"
        >
          {/* Pita P10 - P90 */}
          <polygon points={chart.bandPolygon} fill="var(--accent)" fillOpacity={0.14} />

          {/* Garis target dana */}
          <line
            x1={chart.padLeft}
            x2={chart.width - chart.padRight}
            y1={chart.targetY}
            y2={chart.targetY}
            stroke="var(--success-fg)"
            strokeWidth={1.5}
            strokeDasharray="4 4"
          />
          <text
            x={chart.padLeft + 4}
            y={Math.max(12, chart.targetY - 5)}
            fill="var(--success-fg)"
            fontSize="11"
            fontWeight="600"
          >
            Target {formatCompactRupiah(targetAmount)}
          </text>

          {/* Garis modal disetor */}
          <polyline
            fill="none"
            stroke="var(--slate)"
            strokeWidth={1.5}
            strokeDasharray="3 3"
            points={chart.contribLine}
          />

          {/* Kurva median P50 */}
          <polyline
            fill="none"
            stroke="var(--accent)"
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
            points={chart.medianLine}
          />

          {/* Label sumbu X */}
          <text x={chart.padLeft} y={chart.height - 6} fill="var(--slate)" fontSize="11">
            Bulan 0
          </text>
          <text
            x={chart.width - chart.padRight}
            y={chart.height - 6}
            textAnchor="end"
            fill="var(--slate)"
            fontSize="11"
          >
            Bulan {simHorizon}
          </text>
        </svg>

        <div className="mt-2 flex flex-wrap items-center gap-4 text-[11px] text-[var(--slate)]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2 w-4 rounded-sm bg-[var(--accent)]" />
            Median (P50) &amp; rentang P10–P90
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t border-dashed border-[var(--slate)]" />
            Total modal disetor
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-0.5 w-4 border-t border-dashed border-[var(--success-fg)]" />
            Target dana
          </span>
        </div>
      </div>

      {/* Ringkasan persentil akhir */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-[16px] bg-[var(--studio-mist)] px-4 py-3">
          <div className="text-xs text-[var(--slate)]">Pesimis (P10)</div>
          <div className="mt-1 text-sm font-semibold text-[var(--ink)] tabular-nums">
            {formatRupiah(simulation.percentiles.p10)}
          </div>
        </div>
        <div className="rounded-[16px] bg-[var(--studio-mist)] px-4 py-3">
          <div className="text-xs text-[var(--slate)]">Median (P50)</div>
          <div className="mt-1 text-sm font-semibold text-[var(--ink)] tabular-nums">
            {formatRupiah(simulation.percentiles.p50)}
          </div>
        </div>
        <div className="rounded-[16px] bg-[var(--studio-mist)] px-4 py-3">
          <div className="text-xs text-[var(--slate)]">Optimis (P90)</div>
          <div className="mt-1 text-sm font-semibold text-[var(--ink)] tabular-nums">
            {formatRupiah(simulation.percentiles.p90)}
          </div>
        </div>
      </div>

      {/* What-If Simulator */}
      <div className="flex flex-col gap-3 rounded-[20px] border border-[var(--hairline)] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
            <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
            Simulator What-If (geser untuk uji ketahanan)
          </span>
          {isModified && (
            <button
              type="button"
              onClick={() => {
                setSimMonthly(baseMonthly);
                setSimHorizon(horizonMonths);
              }}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent-link)] hover:underline"
            >
              <RotateCcw aria-hidden="true" className="h-3 w-3" />
              Reset simulasi
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5 text-xs text-[var(--slate)]">
            <span className="flex items-center justify-between">
              <span>Setoran bulanan</span>
              <span className="font-semibold text-[var(--ink)] tabular-nums">
                {formatRupiah(simMonthly)}
              </span>
            </span>
            <input
              type="range"
              aria-label="Simulasi setoran bulanan"
              min={minMonthly}
              max={maxMonthly}
              step={100_000}
              value={simMonthly}
              onChange={(e) => setSimMonthly(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>

          <label className="flex flex-col gap-1.5 text-xs text-[var(--slate)]">
            <span className="flex items-center justify-between">
              <span>Jangka waktu</span>
              <span className="font-semibold text-[var(--ink)] tabular-nums">
                {simHorizon} bulan
              </span>
            </span>
            <input
              type="range"
              aria-label="Simulasi jangka waktu bulan"
              min={minHorizon}
              max={maxHorizon}
              step={1}
              value={simHorizon}
              onChange={(e) => setSimHorizon(Number(e.target.value))}
              className="w-full accent-[var(--accent)]"
            />
          </label>
        </div>
      </div>
    </section>
  );
}
