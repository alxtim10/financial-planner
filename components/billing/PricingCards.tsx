"use client";

import { useState } from "react";
import { Check } from "lucide-react";
import type { PriceTier } from "@/lib/billing/pricing";
import { formatRupiah, yearlySavingPercent } from "@/lib/billing/pricing";

interface PricingCardsProps {
  tiers: PriceTier[];
  currentPlan: "free" | "pro";
}

/**
 * PricingCards — tampilan tier harga Free vs Pro dengan toggle bulanan/tahunan.
 * Angka ilustratif (uji minat). Tidak melakukan transaksi apa pun.
 */
export default function PricingCards({ tiers, currentPlan }: PricingCardsProps) {
  const [yearly, setYearly] = useState(false);

  return (
    <div className="flex flex-col gap-5">
      {/* Toggle siklus */}
      <div className="flex items-center justify-center gap-2">
        <button
          type="button"
          onClick={() => setYearly(false)}
          className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition-colors ${
            !yearly
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "border border-[var(--hairline)] bg-[var(--gallery-white)] text-[var(--slate)] hover:text-[var(--ink)]"
          }`}
        >
          Bulanan
        </button>
        <button
          type="button"
          onClick={() => setYearly(true)}
          className={`min-h-[44px] rounded-full px-5 text-sm font-medium transition-colors ${
            yearly
              ? "bg-[var(--accent)] text-[var(--on-accent)]"
              : "border border-[var(--hairline)] bg-[var(--gallery-white)] text-[var(--slate)] hover:text-[var(--ink)]"
          }`}
        >
          Tahunan
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {tiers.map((tier) => {
          const perMonth = yearly ? tier.yearlyPerMonth : tier.monthly;
          const saving = yearlySavingPercent(tier);
          const isCurrent = tier.id === currentPlan;
          const highlight = tier.id === "pro";
          return (
            <div
              key={tier.id}
              className={`flex flex-col gap-3 rounded-[24px] p-6 ${
                highlight
                  ? "border border-[var(--accent-link)] bg-[var(--accent-soft)]/50"
                  : "border border-[var(--hairline)] bg-[var(--studio-mist)]"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-[var(--ink)]">{tier.name}</h3>
                {isCurrent && (
                  <span className="rounded-full border border-[var(--hairline)] bg-[var(--gallery-white)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--slate)]">
                    Paket kamu
                  </span>
                )}
              </div>

              <div className="flex items-baseline gap-1">
                <span className="text-2xl font-semibold tabular-nums text-[var(--ink)]">
                  {perMonth > 0 ? formatRupiah(perMonth) : "Gratis"}
                </span>
                {perMonth > 0 && <span className="text-sm text-[var(--slate)]">/bln</span>}
              </div>
              {yearly && tier.id === "pro" && saving > 0 && (
                <span className="w-fit rounded-full bg-[var(--accent)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--on-accent)]">
                  Hemat {saving}% dibayar tahunan
                </span>
              )}

              <p className="text-sm text-[var(--slate)]">{tier.tagline}</p>

              <ul className="flex flex-col gap-2 pt-1">
                {tier.features.map((f) => (
                  <li key={f} className="flex items-start gap-2">
                    <span
                      aria-hidden="true"
                      className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[var(--gallery-white)] text-[var(--accent-link)]"
                    >
                      <Check className="h-3 w-3" />
                    </span>
                    <span className="text-sm text-[var(--ink)]">{f}</span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>

      <p className="text-center text-xs text-[var(--slate)]">
        Harga bersifat ilustratif untuk kebutuhan demo; belum ada penagihan.
      </p>
    </div>
  );
}
