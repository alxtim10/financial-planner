"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, SlidersHorizontal } from "lucide-react";
import { computeGoalBudget } from "@/lib/planner/goalBudget";

interface PlannerWhatIfCardProps {
  monthlyIncome: number;
  monthlyExpense: number;
  currentSavings: number;
  targetAmount: number;
  horizonMonths: number;
  onApplyScenario: (payload: {
    targetAmount: number;
    horizonMonths: number;
    monthlyExpense: number;
  }) => void | Promise<void>;
}

function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

/**
 * PlannerWhatIfCard — simulator real-time pada hasil Planner untuk menggeser
 * jangka waktu, target dana, atau pengeluaran bulanan sebelum menyimpan ke API.
 */
export default function PlannerWhatIfCard({
  monthlyIncome,
  monthlyExpense,
  currentSavings,
  targetAmount,
  horizonMonths,
  onApplyScenario,
}: PlannerWhatIfCardProps) {
  const [simHorizon, setSimHorizon] = useState(horizonMonths);
  const [simTarget, setSimTarget] = useState(targetAmount);
  const [simExpense, setSimExpense] = useState(monthlyExpense);

  const isModified =
    simHorizon !== horizonMonths ||
    simTarget !== targetAmount ||
    simExpense !== monthlyExpense;

  const minHorizon = Math.max(3, horizonMonths - 24);
  const maxHorizon = Math.max(minHorizon + 12, horizonMonths + 48);

  const targetStep = targetAmount >= 20_000_000 ? 1_000_000 : 500_000;
  const minTarget = Math.max(
    targetStep,
    Math.round((targetAmount * 0.4) / targetStep) * targetStep,
  );
  const maxTarget = Math.max(
    minTarget + targetStep * 2,
    Math.round((targetAmount * 1.5) / targetStep) * targetStep,
  );

  const maxExpense = Math.max(monthlyExpense, monthlyIncome);

  const liveResult = useMemo(
    () =>
      computeGoalBudget({
        monthlyIncome,
        monthlyExpense: simExpense,
        currentSavings,
        targetAmount: simTarget,
        horizonMonths: simHorizon,
      }),
    [monthlyIncome, simExpense, currentSavings, simTarget, simHorizon],
  );

  const severityLabel =
    liveResult.feasibility.severity === "ok"
      ? "Layak"
      : liveResult.feasibility.severity === "tight"
        ? "Ketat"
        : "Tidak layak";
  const severityBadge =
    liveResult.feasibility.severity === "ok"
      ? "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-fg)]"
      : liveResult.feasibility.severity === "tight"
        ? "border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)]"
        : "border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)]";

  return (
    <section
      aria-label="Simulator What-If Planner"
      className="flex flex-col gap-4 rounded-[28px] border border-[var(--hairline)] bg-[var(--gallery-white)] p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <SlidersHorizontal aria-hidden="true" className="h-4 w-4 text-[var(--ink)]" />
          <h3 className="text-sm font-semibold text-[var(--ink)]">
            Simulator What-If Real-Time
          </h3>
        </div>
        <span className={`rounded-full border px-3 py-0.5 text-xs font-semibold ${severityBadge}`}>
          {severityLabel}
        </span>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <label className="flex flex-col gap-1.5 text-xs text-[var(--slate)]">
          <span className="flex items-center justify-between">
            <span>Jangka waktu</span>
            <span className="font-semibold text-[var(--ink)] tabular-nums">
              {simHorizon} bln
            </span>
          </span>
          <input
            type="range"
            aria-label="Ubah jangka waktu bulan"
            min={minHorizon}
            max={maxHorizon}
            step={1}
            value={simHorizon}
            onChange={(e) => setSimHorizon(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-[var(--slate)]">
          <span className="flex items-center justify-between">
            <span>Target dana</span>
            <span className="font-semibold text-[var(--ink)] tabular-nums">
              {formatRupiah(simTarget)}
            </span>
          </span>
          <input
            type="range"
            aria-label="Ubah target dana"
            min={minTarget}
            max={maxTarget}
            step={targetStep}
            value={simTarget}
            onChange={(e) => setSimTarget(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>

        <label className="flex flex-col gap-1.5 text-xs text-[var(--slate)]">
          <span className="flex items-center justify-between">
            <span>Pengeluaran</span>
            <span className="font-semibold text-[var(--ink)] tabular-nums">
              {formatRupiah(simExpense)}
            </span>
          </span>
          <input
            type="range"
            aria-label="Ubah pengeluaran bulanan"
            min={0}
            max={maxExpense}
            step={250_000}
            value={simExpense}
            onChange={(e) => setSimExpense(Number(e.target.value))}
            className="w-full accent-[var(--accent)]"
          />
        </label>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="rounded-[16px] bg-[var(--studio-mist)] px-4 py-3">
          <div className="text-xs text-[var(--slate)]">Harus ditabung / bln</div>
          <div className="mt-1 text-base font-semibold text-[var(--ink)] tabular-nums">
            {formatRupiah(liveResult.ditabung)}
          </div>
        </div>
        <div className="rounded-[16px] bg-[var(--studio-mist)] px-4 py-3">
          <div className="text-xs text-[var(--slate)]">Sisa keinginan / bln</div>
          <div className="mt-1 text-base font-semibold text-[var(--ink)] tabular-nums">
            {formatRupiah(liveResult.keinginan)}
          </div>
        </div>
      </div>

      {isModified && (
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() =>
              onApplyScenario({
                targetAmount: simTarget,
                horizonMonths: simHorizon,
                monthlyExpense: simExpense,
              })
            }
            className="ui-primary-action"
          >
            <Check aria-hidden="true" className="h-4 w-4" />
            Terapkan ke rencana
          </button>
          <button
            type="button"
            onClick={() => {
              setSimHorizon(horizonMonths);
              setSimTarget(targetAmount);
              setSimExpense(monthlyExpense);
            }}
            className="ui-secondary-action"
          >
            <RotateCcw aria-hidden="true" className="h-4 w-4" />
            Reset
          </button>
        </div>
      )}
    </section>
  );
}
