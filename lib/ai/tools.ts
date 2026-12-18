import type { FunctionDeclaration } from "@google/genai";
import { evaluateEmergencyFund } from "@/lib/financial/emergencyFund";
import {
  applyInstrumentPreference,
  getAllocation,
  INSTRUMENT_CATEGORIES,
  isInstrumentCategory,
  type InstrumentCategory,
} from "@/lib/investment/allocation";
import {
  calculateMonthlyContribution,
  projectInvestment,
} from "@/lib/investment/projection";
import { runMonteCarloSimulation } from "@/lib/investment/monteCarlo";
import { computeGoalBudget } from "@/lib/planner/goalBudget";
import { computeTradeOffs } from "@/lib/planner/tradeoffs";
import type { RiskProfile } from "@/types/finance";

export type FinancialToolName =
  | "simulate_investment_goal"
  | "simulate_budget_plan"
  | "evaluate_emergency_fund"
  | "run_monte_carlo_simulation";

export type ToolExecutionResult =
  | { ok: true; name: FinancialToolName; data: Record<string, unknown> }
  | { ok: false; name: string; error: string };

const VALID_RISK_PROFILES: readonly RiskProfile[] = [
  "Konservatif",
  "Moderat",
  "Agresif",
];

/**
 * Deklarasi tool deterministik untuk Gemini Function Calling di /api/chat.
 * Seluruh skenario "bagaimana jika" dieksekusi oleh pure function di lib/,
 * bukan dihitung manual oleh LLM.
 */
export const CHAT_TOOL_DECLARATIONS: FunctionDeclaration[] = [
  {
    name: "simulate_investment_goal",
    description:
      "Simulasikan rekomendasi alokasi investasi, estimasi imbal hasil tahunan, setoran bulanan, dan proyeksi nilai akhir secara deterministik untuk satu target tujuan.",
    parametersJsonSchema: {
      type: "object",
      additionalProperties: false,
      required: ["targetAmount", "horizonMonths", "currentSavings", "riskProfile"],
      properties: {
        targetAmount: {
          type: "number",
          description: "Target dana dalam Rupiah (> 0).",
        },
        horizonMonths: {
          type: "integer",
          description: "Jangka waktu dalam bulan (bilangan bulat > 0).",
        },
        currentSavings: {
          type: "number",
          description: "Tabungan awal dalam Rupiah (>= 0).",
        },
        riskProfile: {
          type: "string",
          enum: [...VALID_RISK_PROFILES],
          description: "Klasifikasi profil risiko pengguna.",
        },
        selectedInstruments: {
          type: "array",
          items: { type: "string", enum: [...INSTRUMENT_CATEGORIES] },
          description: "Opsional: batasi simulasi ke kategori instrumen tertentu.",
        },
      },
    },
  },
  {
    name: "simulate_budget_plan",
    description:
      "Simulasikan pembagian anggaran goal-driven (Kebutuhan, Keinginan, Ditabung), status kelayakan (ok/tight/impossible), dan opsi penyesuaian trade-off bila ketat atau tidak layak.",
    parametersJsonSchema: {
      type: "object",
      additionalProperties: false,
      required: [
        "monthlyIncome",
        "monthlyExpense",
        "currentSavings",
        "targetAmount",
        "horizonMonths",
      ],
      properties: {
        monthlyIncome: { type: "number", description: "Pemasukan bulanan (> 0)." },
        monthlyExpense: { type: "number", description: "Pengeluaran bulanan (>= 0)." },
        currentSavings: { type: "number", description: "Tabungan saat ini (>= 0)." },
        targetAmount: { type: "number", description: "Target dana (> 0)." },
        horizonMonths: {
          type: "integer",
          description: "Jangka waktu dalam bulan (bilangan bulat > 0).",
        },
      },
    },
  },
  {
    name: "evaluate_emergency_fund",
    description:
      "Hitung kesiapan dana darurat (jumlah bulan pengeluaran), tier (VULNERABLE/ADEQUATE/STRONG), target ideal 6 bulan, dan kekurangan dana.",
    parametersJsonSchema: {
      type: "object",
      additionalProperties: false,
      required: ["currentSavings", "monthlyExpense"],
      properties: {
        currentSavings: { type: "number", description: "Tabungan likuid saat ini (>= 0)." },
        monthlyExpense: { type: "number", description: "Pengeluaran bulanan (>= 0)." },
      },
    },
  },
  {
    name: "run_monte_carlo_simulation",
    description:
      "Jalankan simulasi stokastik Monte Carlo (1.000 jalur pasar) untuk menghitung peluang tercapainya target investasi beserta skenario P10 (pesimis), P50 (median), dan P90 (optimis).",
    parametersJsonSchema: {
      type: "object",
      additionalProperties: false,
      required: [
        "targetAmount",
        "horizonMonths",
        "currentSavings",
        "monthlyContribution",
        "riskProfile",
      ],
      properties: {
        targetAmount: { type: "number", description: "Target dana dalam Rupiah (> 0)." },
        horizonMonths: {
          type: "integer",
          description: "Jangka waktu dalam bulan (bilangan bulat > 0).",
        },
        currentSavings: { type: "number", description: "Tabungan awal (>= 0)." },
        monthlyContribution: { type: "number", description: "Setoran bulanan (>= 0)." },
        riskProfile: {
          type: "string",
          enum: [...VALID_RISK_PROFILES],
          description: "Profil risiko portofolio.",
        },
        selectedInstruments: {
          type: "array",
          items: { type: "string", enum: [...INSTRUMENT_CATEGORIES] },
          description: "Opsional: kategori instrumen pilihan.",
        },
      },
    },
  },
];

function isFinitePositive(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v > 0;
}

function isFiniteNonNegative(v: unknown): v is number {
  return typeof v === "number" && Number.isFinite(v) && v >= 0;
}

function isPositiveInt(v: unknown): v is number {
  return typeof v === "number" && Number.isInteger(v) && v > 0;
}

/**
 * Eksekusi satu pemanggilan tool secara aman dan deterministik.
 * Mengembalikan hasil terstruktur tanpa melempar error ke caller.
 */
export function executeFinancialTool(
  name: string,
  rawArgs: unknown,
): ToolExecutionResult {
  const args =
    typeof rawArgs === "object" && rawArgs !== null
      ? (rawArgs as Record<string, unknown>)
      : {};

  try {
    if (name === "simulate_investment_goal") {
      const {
        targetAmount,
        horizonMonths,
        currentSavings,
        riskProfile,
        selectedInstruments,
      } = args;

      if (!isFinitePositive(targetAmount)) {
        return { ok: false, name, error: "targetAmount harus angka > 0." };
      }
      if (!isPositiveInt(horizonMonths)) {
        return { ok: false, name, error: "horizonMonths harus bilangan bulat > 0." };
      }
      if (!isFiniteNonNegative(currentSavings)) {
        return { ok: false, name, error: "currentSavings harus angka >= 0." };
      }
      if (
        typeof riskProfile !== "string" ||
        !(VALID_RISK_PROFILES as readonly string[]).includes(riskProfile)
      ) {
        return {
          ok: false,
          name,
          error: "riskProfile harus Konservatif, Moderat, atau Agresif.",
        };
      }

      const preferred: InstrumentCategory[] = Array.isArray(selectedInstruments)
        ? selectedInstruments.filter((x): x is InstrumentCategory => isInstrumentCategory(x))
        : [];

      const baseAllocation = getAllocation(horizonMonths, riskProfile as RiskProfile);
      const allocation = applyInstrumentPreference(baseAllocation, preferred);
      const monthlyContribution = calculateMonthlyContribution({
        futureValue: targetAmount,
        presentValue: currentSavings,
        annualReturn: allocation.annualReturn,
        horizonMonths,
      });
      const projection = projectInvestment({
        presentValue: currentSavings,
        monthlyContribution,
        annualReturn: allocation.annualReturn,
        horizonMonths,
        composition: allocation.composition,
      });

      return {
        ok: true,
        name,
        data: {
          targetAmount,
          horizonMonths,
          currentSavings,
          riskProfile,
          annualReturnPercent: Number((allocation.annualReturn * 100).toFixed(2)),
          monthlyContribution: Math.round(monthlyContribution),
          composition: allocation.composition,
          projection: {
            futureValue: projection.futureValue,
            totalContributed: projection.totalContributed,
            totalGrowth: projection.totalGrowth,
          },
        },
      };
    }

    if (name === "simulate_budget_plan") {
      const {
        monthlyIncome,
        monthlyExpense,
        currentSavings,
        targetAmount,
        horizonMonths,
      } = args;

      if (!isFinitePositive(monthlyIncome)) {
        return { ok: false, name, error: "monthlyIncome harus angka > 0." };
      }
      if (!isFiniteNonNegative(monthlyExpense)) {
        return { ok: false, name, error: "monthlyExpense harus angka >= 0." };
      }
      if (!isFiniteNonNegative(currentSavings)) {
        return { ok: false, name, error: "currentSavings harus angka >= 0." };
      }
      if (!isFinitePositive(targetAmount)) {
        return { ok: false, name, error: "targetAmount harus angka > 0." };
      }
      if (!isPositiveInt(horizonMonths)) {
        return { ok: false, name, error: "horizonMonths harus bilangan bulat > 0." };
      }

      const budget = computeGoalBudget({
        monthlyIncome,
        monthlyExpense,
        currentSavings,
        targetAmount,
        horizonMonths,
      });

      const tradeOffs =
        budget.feasibility.severity !== "ok"
          ? computeTradeOffs({
              monthlyIncome,
              monthlyExpense,
              currentSavings,
              targetAmount,
              horizonMonths,
              ditabung: budget.ditabung,
              kebutuhan: budget.kebutuhan,
              keinginan: budget.keinginan,
            })
          : [];

      return {
        ok: true,
        name,
        data: {
          ditabungPerBulan: Math.round(budget.ditabung),
          kebutuhanPerBulan: Math.round(budget.kebutuhan),
          keinginanPerBulan: Math.round(budget.keinginan),
          ditabungPersen: Number(budget.ditabungPct.toFixed(1)),
          kebutuhanPersen: Number(budget.kebutuhanPct.toFixed(1)),
          keinginanPersen: Number(budget.keinginanPct.toFixed(1)),
          alreadyReached: budget.alreadyReached,
          feasibility: budget.feasibility,
          tradeOffs,
        },
      };
    }

    if (name === "evaluate_emergency_fund") {
      const { currentSavings, monthlyExpense } = args;
      if (!isFiniteNonNegative(currentSavings)) {
        return { ok: false, name, error: "currentSavings harus angka >= 0." };
      }
      if (!isFiniteNonNegative(monthlyExpense)) {
        return { ok: false, name, error: "monthlyExpense harus angka >= 0." };
      }

      const analysis = evaluateEmergencyFund(currentSavings, monthlyExpense);
      return {
        ok: true,
        name,
        data: {
          coverageMonths: Number(analysis.coverageMonths.toFixed(1)),
          tier: analysis.tier,
          targetMonths: analysis.targetMonths,
          targetAmount: Math.round(analysis.targetAmount),
          shortfallAmount: Math.round(analysis.shortfallAmount),
          advisoryMessage: analysis.advisoryMessage,
        },
      };
    }

    if (name === "run_monte_carlo_simulation") {
      const {
        targetAmount,
        horizonMonths,
        currentSavings,
        monthlyContribution,
        riskProfile,
        selectedInstruments,
      } = args;

      if (!isFinitePositive(targetAmount)) {
        return { ok: false, name, error: "targetAmount harus angka > 0." };
      }
      if (!isPositiveInt(horizonMonths)) {
        return { ok: false, name, error: "horizonMonths harus bilangan bulat > 0." };
      }
      if (!isFiniteNonNegative(currentSavings)) {
        return { ok: false, name, error: "currentSavings harus angka >= 0." };
      }
      if (!isFiniteNonNegative(monthlyContribution)) {
        return { ok: false, name, error: "monthlyContribution harus angka >= 0." };
      }
      if (
        typeof riskProfile !== "string" ||
        !(VALID_RISK_PROFILES as readonly string[]).includes(riskProfile)
      ) {
        return {
          ok: false,
          name,
          error: "riskProfile harus Konservatif, Moderat, atau Agresif.",
        };
      }

      const preferred: InstrumentCategory[] = Array.isArray(selectedInstruments)
        ? selectedInstruments.filter((x): x is InstrumentCategory => isInstrumentCategory(x))
        : [];
      const baseAllocation = getAllocation(horizonMonths, riskProfile as RiskProfile);
      const allocation = applyInstrumentPreference(baseAllocation, preferred);

      const mc = runMonteCarloSimulation({
        presentValue: currentSavings,
        monthlyContribution,
        targetAmount,
        horizonMonths,
        annualReturn: allocation.annualReturn,
        composition: allocation.composition,
      });

      return {
        ok: true,
        name,
        data: {
          iterations: mc.iterations,
          successProbabilityPercent: Math.round(mc.successProbability * 100),
          portfolioVolatilityPercent: Number((mc.portfolioVolatility * 100).toFixed(1)),
          percentiles: mc.percentiles,
        },
      };
    }

    return { ok: false, name, error: `Tool "${name}" tidak dikenal.` };
  } catch (err) {
    return {
      ok: false,
      name,
      error: err instanceof Error ? err.message : "Gagal mengeksekusi tool.",
    };
  }
}
