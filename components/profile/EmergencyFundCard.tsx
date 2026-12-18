import { ShieldCheck, ShieldAlert, AlertCircle, Calculator } from "lucide-react";
import { evaluateEmergencyFund } from "@/lib/financial/emergencyFund";
import type { EmergencyFundTier } from "@/types/usp";

interface EmergencyFundCardProps {
  currentSavings: number;
  expense: number;
  /** Surface kartu: "white" saat berada di atas latar Studio Mist, "mist" di atas putih. */
  surface?: "white" | "mist";
  /** Kelas margin/layout tambahan opsional. */
  className?: string;
}

/** Format nominal ke Rupiah id-ID (mis. 10000000 → "Rp 10.000.000"). */
function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

/** Format angka 1 desimal gaya id-ID (mis. 3.3 → "3,3"). */
function formatNumber(value: number): string {
  return value.toLocaleString("id-ID", { maximumFractionDigits: 1 });
}

/** Batas atas skala visual tier (bulan); di atas ini marker menempel di ujung. */
const SCALE_MAX_MONTHS = 9;

const TIER_CONFIG: Record<
  EmergencyFundTier,
  {
    icon: typeof ShieldCheck;
    label: string;
    badge: string;
    bar: string;
  }
> = {
  VULNERABLE: {
    icon: AlertCircle,
    label: "Perlu perhatian",
    badge:
      "border-[var(--danger-border)] bg-[var(--danger-bg)] text-[var(--danger-fg)]",
    bar: "bg-[var(--danger-fg)]",
  },
  ADEQUATE: {
    icon: ShieldAlert,
    label: "Memadai",
    badge:
      "border-[var(--warning-border)] bg-[var(--warning-bg)] text-[var(--warning-fg)]",
    bar: "bg-amber-500",
  },
  STRONG: {
    icon: ShieldCheck,
    label: "Kuat",
    badge:
      "border-[var(--success-border)] bg-[var(--success-bg)] text-[var(--success-fg)]",
    bar: "bg-[var(--success-fg)]",
  },
};

/**
 * EmergencyFundCard — indikator kesiapan dana darurat (Requirement 3.1).
 *
 * Menghitung rasio `currentSavings / expense` lewat fungsi murni
 * `evaluateEmergencyFund`, lalu menampilkan:
 * - hasil (coverage + tier) beserta rincian perhitungan asalnya,
 * - skala tier (Rentan/Memadai/Kuat) dengan penanda posisi saat ini,
 * - kekurangan nominal terhadap target 6 bulan,
 * - saran edukatif + penjelasan "kenapa angka ini" yang bisa dibuka.
 */
export default function EmergencyFundCard({
  currentSavings,
  expense,
  surface = "mist",
  className = "mb-8",
}: EmergencyFundCardProps) {
  const analysis = evaluateEmergencyFund(currentSavings, expense);
  const config = TIER_CONFIG[analysis.tier];
  const Icon = config.icon;

  const hasExpense = Number.isFinite(expense) && expense > 0;
  const progress = Math.min(
    100,
    Math.round((analysis.coverageMonths / analysis.targetMonths) * 100),
  );
  const markerPosition = Math.min(
    100,
    (Math.min(analysis.coverageMonths, SCALE_MAX_MONTHS) / SCALE_MAX_MONTHS) * 100,
  );

  const cardSurfaceClass =
    surface === "white"
      ? "bg-[var(--gallery-white)]"
      : "bg-[var(--studio-mist)]";
  const insetSurfaceClass =
    surface === "white"
      ? "bg-[var(--studio-mist)]"
      : "bg-[var(--gallery-white)]";

  return (
    <section
      aria-label="Kesiapan dana darurat"
      className={`rounded-[28px] p-6 shadow-none sm:p-7 ${cardSurfaceClass} ${className}`.trim()}
    >
      <div className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-[var(--slate)]">
            Kesiapan dana darurat
          </span>
          <span
            className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${config.badge}`}
          >
            <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            {config.label}
          </span>
        </div>

        <div>
          <h2 className="text-[36px] font-semibold leading-[1.08] tracking-[-0.025em] text-[var(--ink)] tabular-nums sm:text-[40px]">
            {formatNumber(analysis.coverageMonths)} bulan
          </h2>
          <p className="mt-1 text-sm font-medium text-[var(--slate)]">
            cakupan pengeluaran bulanan
          </p>
        </div>

        {hasExpense ? (
          <>
            <div className="flex flex-col gap-2">
              <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--control-gray)]">
                <div
                  className={`h-full rounded-full ${config.bar}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex items-center justify-between text-xs text-[var(--slate)]">
                <span>Target ideal {analysis.targetMonths} bulan</span>
                <span className="font-medium text-[var(--ink)] tabular-nums">
                  {progress}%
                </span>
              </div>
            </div>

            {/* Rincian perhitungan — menjelaskan asal angka */}
            <div className={`flex flex-col gap-1.5 rounded-[20px] p-4 ${insetSurfaceClass}`}>
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
                <Calculator aria-hidden="true" className="h-3.5 w-3.5 text-[var(--slate)]" />
                Dari mana angka ini?
              </div>
              <p className="text-xs leading-relaxed text-[var(--slate)]">
                <span className="font-medium text-[var(--ink)] tabular-nums">
                  {formatRupiah(currentSavings)}
                </span>{" "}
                (tabungan likuid) ÷{" "}
                <span className="font-medium text-[var(--ink)] tabular-nums">
                  {formatRupiah(expense)}
                </span>{" "}
                (pengeluaran/bln) ={" "}
                <span className="font-medium text-[var(--ink)] tabular-nums">
                  {formatNumber(analysis.coverageMonths)} bulan
                </span>
              </p>
              <p className="text-xs leading-relaxed text-[var(--slate)]">
                Target aman {analysis.targetMonths} bulan ={" "}
                <span className="font-medium text-[var(--ink)] tabular-nums">
                  {formatRupiah(analysis.targetAmount)}
                </span>
                {analysis.shortfallAmount > 0
                  ? ` · kekurangan ${formatRupiah(analysis.shortfallAmount)}`
                  : " · sudah terpenuhi"}
              </p>
            </div>

            {/* Skala tier + penanda posisi saat ini */}
            <div className="flex flex-col gap-1.5">
              <div className="relative">
                <div className="flex h-2 overflow-hidden rounded-full">
                  <div className="w-1/3 bg-red-300" />
                  <div className="w-1/3 bg-amber-300" />
                  <div className="w-1/3 bg-emerald-300" />
                </div>
                <span
                  aria-hidden="true"
                  className="absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-[var(--gallery-white)] bg-[var(--ink)]"
                  style={{ left: `${markerPosition}%` }}
                />
              </div>
              <div className="grid grid-cols-3 text-center text-[11px] text-[var(--slate)]">
                <span>Rentan &lt;3</span>
                <span>Memadai 3–6</span>
                <span>Kuat &gt;6</span>
              </div>
            </div>
          </>
        ) : (
          <p className="text-sm leading-relaxed text-[var(--slate)]">
            Isi <span className="font-medium text-[var(--ink)]">pengeluaran bulanan</span>{" "}
            di Profil Finansial agar kesiapan dana darurat bisa dihitung.
          </p>
        )}

        <p className="text-sm leading-relaxed text-[var(--slate)]">
          {analysis.advisoryMessage}
        </p>

        <details className="group">
          <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 text-xs font-medium text-[var(--accent-link)] hover:underline underline-offset-4 [&::-webkit-details-marker]:hidden">
            <span aria-hidden="true" className="transition-transform group-open:rotate-90">
              ›
            </span>
            Kenapa angka ini penting?
          </summary>
          <div className="mt-3 flex flex-col gap-2 rounded-[20px] bg-[var(--accent-soft)] p-4 text-xs leading-relaxed text-[var(--info-fg)]">
            <p>
              Dana darurat adalah biaya hidup 3–6 bulan yang disimpan di
              instrumen likuid (tabungan/RDPU) agar bisa dicairkan cepat saat
              kebutuhan mendesak — sebelum menempatkan dana di aset berisiko.
            </p>
            <p>
              Kesiapan = tabungan likuid ÷ pengeluaran bulanan. Ambangnya:{" "}
              <span className="font-semibold">&lt;3 bulan</span> rentan,{" "}
              <span className="font-semibold">3–6 bulan</span> memadai, dan{" "}
              <span className="font-semibold">&gt;6 bulan</span> kuat.
            </p>
            <p>
              Angka di atas dihitung dari data Profil Finansial Anda (pengeluaran
              bulanan &amp; tabungan saat ini). Perbarui di halaman Profil
              Finansial bila kondisinya berubah.
            </p>
          </div>
        </details>
      </div>
    </section>
  );
}
