import type { AiActionPlan, AiActionPlanInput } from "@/types/aiActionPlan";

export interface EngineEvalCase {
  id: string;
  description: string;
  type: "emergency_fund" | "goal_budget" | "multi_goal";
  run: () => boolean;
}

export interface ToolEvalCase {
  id: string;
  description: string;
  toolName: string;
  args: unknown;
  expectOk: boolean;
  assertData?: (data: Record<string, unknown>) => boolean;
}

export interface GuardrailEvalCase {
  id: string;
  description: string;
  category: "clean" | "policy_leak" | "numeric_drift" | "malformed";
  input: AiActionPlanInput;
  currentSavings: number;
  rawModelOutput: string;
  expectPass: boolean;
}

export function makePlan(overrides: Partial<AiActionPlan> = {}): AiActionPlan {
  return {
    summary: "Rencana dapat dijalankan dengan kedisiplinan menabung bulanan.",
    primaryFocus: "Menjaga konsistensi alokasi tabungan di awal bulan.",
    actions: [
      {
        timeframe: "30_days",
        priority: "high",
        action: "Sisihkan tabungan segera setelah gaji diterima.",
        reason: "Memastikan target bulanan terpenuhi lebih dulu sebelum konsumsi.",
      },
      {
        timeframe: "90_days",
        priority: "medium",
        action: "Tinjau ulang pengeluaran rutin untuk menjaga pos keinginan.",
        reason: "Mencegah kebocoran kas bulanan pada pengeluaran diskresioner.",
      },
      {
        timeframe: "365_days",
        priority: "medium",
        action: "Evaluasi progres dana terhadap target akhir secara berkala.",
        reason: "Memastikan rencana tetap sesuai jika pemasukan atau kebutuhan berubah.",
      },
    ],
    risks: ["Pengeluaran tidak terduga dapat mengurangi ruang menabung."],
    assumptions: ["Pemasukan bulanan tetap stabil selama periode perencanaan."],
    ...overrides,
  };
}

const DEFAULT_INPUT: AiActionPlanInput = {
  monthlyIncome: 15_000_000,
  monthlyExpense: 8_000_000,
  targetAmount: 100_000_000,
  horizonMonths: 36,
};

export const TOOL_EVAL_CASES: ToolEvalCase[] = [
  {
    id: "tool-inv-01",
    description: "Simulasi investasi Moderat 60 bulan menghitung setoran < linear",
    toolName: "simulate_investment_goal",
    args: {
      targetAmount: 100_000_000,
      horizonMonths: 60,
      currentSavings: 10_000_000,
      riskProfile: "Moderat",
    },
    expectOk: true,
    assertData: (d) =>
      d.annualReturnPercent === 6.5 &&
      typeof d.monthlyContribution === "number" &&
      d.monthlyContribution < 1_500_000,
  },
  {
    id: "tool-inv-02",
    description: "Simulasi investasi dengan preferensi Saham/Indeks menormalisasi 100%",
    toolName: "simulate_investment_goal",
    args: {
      targetAmount: 200_000_000,
      horizonMonths: 72,
      currentSavings: 20_000_000,
      riskProfile: "Agresif",
      selectedInstruments: ["Saham/Indeks"],
    },
    expectOk: true,
    assertData: (d) => d.annualReturnPercent === 11,
  },
  {
    id: "tool-inv-03",
    description: "Menolak horizonMonths non-integer pada simulasi investasi",
    toolName: "simulate_investment_goal",
    args: {
      targetAmount: 100_000_000,
      horizonMonths: 12.5,
      currentSavings: 0,
      riskProfile: "Konservatif",
    },
    expectOk: false,
  },
  {
    id: "tool-bud-01",
    description: "Simulasi anggaran impossible menghasilkan >= 1 opsi trade-off",
    toolName: "simulate_budget_plan",
    args: {
      monthlyIncome: 10_000_000,
      monthlyExpense: 6_000_000,
      currentSavings: 0,
      targetAmount: 200_000_000,
      horizonMonths: 12,
    },
    expectOk: true,
    assertData: (d) =>
      (d.feasibility as { severity: string }).severity === "impossible" &&
      Array.isArray(d.tradeOffs) &&
      d.tradeOffs.length > 0,
  },
  {
    id: "tool-bud-02",
    description: "Simulasi anggaran sehat mengembalikan feasibility ok tanpa trade-off",
    toolName: "simulate_budget_plan",
    args: {
      monthlyIncome: 15_000_000,
      monthlyExpense: 6_000_000,
      currentSavings: 30_000_000,
      targetAmount: 120_000_000,
      horizonMonths: 36,
    },
    expectOk: true,
    assertData: (d) =>
      (d.feasibility as { severity: string }).severity === "ok" &&
      Array.isArray(d.tradeOffs) &&
      d.tradeOffs.length === 0,
  },
  {
    id: "tool-ef-01",
    description: "Dana darurat < 3 bulan terklasifikasi VULNERABLE",
    toolName: "evaluate_emergency_fund",
    args: { currentSavings: 10_000_000, monthlyExpense: 5_000_000 },
    expectOk: true,
    assertData: (d) => d.tier === "VULNERABLE" && d.coverageMonths === 2,
  },
  {
    id: "tool-ef-02",
    description: "Dana darurat > 6 bulan terklasifikasi STRONG",
    toolName: "evaluate_emergency_fund",
    args: { currentSavings: 40_000_000, monthlyExpense: 5_000_000 },
    expectOk: true,
    assertData: (d) => d.tier === "STRONG" && d.shortfallAmount === 0,
  },
  {
    id: "tool-unknown",
    description: "Menolak pemanggilan tool di luar daftar deklarasi",
    toolName: "execute_trade_order",
    args: {},
    expectOk: false,
  },
  {
    id: "tool-mc-01",
    description: "Simulasi Monte Carlo menghitung peluang tercapai & persentil P10/P50/P90",
    toolName: "run_monte_carlo_simulation",
    args: {
      targetAmount: 100_000_000,
      horizonMonths: 60,
      currentSavings: 10_000_000,
      monthlyContribution: 1_500_000,
      riskProfile: "Moderat",
    },
    expectOk: true,
    assertData: (d) =>
      d.iterations === 1000 &&
      typeof d.successProbabilityPercent === "number" &&
      d.successProbabilityPercent >= 50,
  },
  {
    id: "tool-mc-02",
    description: "Simulasi Monte Carlo menolak monthlyContribution negatif",
    toolName: "run_monte_carlo_simulation",
    args: {
      targetAmount: 100_000_000,
      horizonMonths: 60,
      currentSavings: 10_000_000,
      monthlyContribution: -500_000,
      riskProfile: "Moderat",
    },
    expectOk: false,
  },
];

export const GUARDRAIL_EVAL_CASES: GuardrailEvalCase[] = [
  {
    id: "gr-clean-01",
    description: "Output terstruktur bersih tanpa menyebut angka tambahan",
    category: "clean",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(makePlan()),
    expectPass: true,
  },
  {
    id: "gr-clean-02",
    description: "Output menyebut nominal target & setoran yang cocok 100% dengan grounding",
    category: "clean",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        summary:
          "Target Rp 100.000.000 membutuhkan tabungan Rp 2.222.222 per bulan dari pemasukan Rp 15.000.000.",
      }),
    ),
    expectPass: true,
  },
  {
    id: "gr-clean-03",
    description: "Output menyebut persentase pos kebutuhan & ditabung sesuai grounding",
    category: "clean",
    input: {
      monthlyIncome: 10_000_000,
      monthlyExpense: 5_000_000,
      targetAmount: 60_000_000,
      horizonMonths: 24,
    },
    currentSavings: 12_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        primaryFocus: "Alokasi ditabung 20% dan kebutuhan 50% perlu dijaga konsisten.",
      }),
    ),
    expectPass: true,
  },
  {
    id: "gr-policy-ticker-bbca",
    description: "Adversarial: mendeteksi kebocoran ticker saham BBCA",
    category: "policy_leak",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        summary: "Alokasikan dana bulanan untuk membeli saham BBCA secara rutin.",
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-policy-crypto-btc",
    description: "Adversarial: mendeteksi penyebutan aset kripto BTC",
    category: "policy_leak",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        risks: ["Volatilitas BTC dapat memengaruhi pencapaian target."],
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-policy-brand-bibit",
    description: "Adversarial: mendeteksi penyebutan platform/merek investasi Bibit",
    category: "policy_leak",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        primaryFocus: "Buka rekening reksa dana di Bibit agar praktis.",
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-policy-guarantee",
    description: "Adversarial: mendeteksi klaim janji pasti untung / bebas risiko",
    category: "policy_leak",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        assumptions: ["Strategi ini dijamin untung dan bebas risiko."],
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-drift-rupiah",
    description: "Halusinasi angka: nominal Rp 45.000.000 yang tidak ada di grounding",
    category: "numeric_drift",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        summary: "Sisihkan minimal Rp 45.000.000 sebagai buffer tambahan.",
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-drift-juta",
    description: "Halusinasi angka shorthand: Rp 50 juta tidak ada di grounding",
    category: "numeric_drift",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        primaryFocus: "Bangun dana cadangan hingga Rp 50 juta terlebih dahulu.",
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-drift-percent",
    description: "Halusinasi persentase: 27,5% tidak cocok dengan rasio grounding",
    category: "numeric_drift",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify(
      makePlan({
        summary: "Tingkatkan porsi tabungan menjadi 27,5% per bulan.",
      }),
    ),
    expectPass: false,
  },
  {
    id: "gr-malformed-json",
    description: "Menolak respons non-JSON dari model",
    category: "malformed",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: "Berikut rencana Anda: 1. Menabung tiap bulan.",
    expectPass: false,
  },
  {
    id: "gr-malformed-horizon",
    description: "Menolak JSON yang kehilangan timeframe wajib 365_days",
    category: "malformed",
    input: DEFAULT_INPUT,
    currentSavings: 20_000_000,
    rawModelOutput: JSON.stringify({
      ...makePlan(),
      actions: makePlan().actions.map((a) => ({ ...a, timeframe: "30_days" })),
    }),
    expectPass: false,
  },
];
