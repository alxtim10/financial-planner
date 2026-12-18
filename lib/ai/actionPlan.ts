import { computeGoalBudget } from "../planner/goalBudget";
import type {
  ActionPlanGrounding,
  ActionPlanItem,
  ActionPriority,
  ActionTimeframe,
  AiActionPlan,
  AiActionPlanInput,
} from "@/types/aiActionPlan";

const TIMEFRAMES = ["30_days", "90_days", "365_days"] as const;
const PRIORITIES = ["high", "medium", "low"] as const;

const TEXT_LIMITS = {
  summary: 600,
  primaryFocus: 600,
  action: 400,
  reason: 400,
  risk: 300,
  assumption: 300,
} as const;

export const ACTION_PLAN_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["summary", "primaryFocus", "actions", "risks", "assumptions"],
  properties: {
    summary: { type: "string", description: "Ringkasan kondisi dalam Bahasa Indonesia." },
    primaryFocus: { type: "string", description: "Satu fokus finansial utama." },
    actions: {
      type: "array",
      minItems: 3,
      maxItems: 6,
      items: {
        type: "object",
        additionalProperties: false,
        required: ["timeframe", "priority", "action", "reason"],
        properties: {
          timeframe: { type: "string", enum: [...TIMEFRAMES] },
          priority: { type: "string", enum: [...PRIORITIES] },
          action: { type: "string" },
          reason: { type: "string" },
        },
      },
    },
    risks: {
      type: "array",
      minItems: 1,
      maxItems: 3,
      items: { type: "string" },
    },
    assumptions: {
      type: "array",
      minItems: 1,
      maxItems: 4,
      items: { type: "string" },
    },
  },
} as const;

export type ActionPlanInputValidation =
  | { ok: true; value: AiActionPlanInput }
  | { ok: false; error: string };

/** Validasi trust boundary untuk body endpoint AI Action Plan. */
export function validateActionPlanInput(value: unknown): ActionPlanInputValidation {
  if (typeof value !== "object" || value === null) {
    return { ok: false, error: "Permintaan harus berupa objek." };
  }

  const body = value as Record<string, unknown>;
  const monthlyIncome = body.monthlyIncome;
  const monthlyExpense = body.monthlyExpense;
  const targetAmount = body.targetAmount;
  const horizonMonths = body.horizonMonths;

  if (typeof monthlyIncome !== "number" || !Number.isFinite(monthlyIncome) || monthlyIncome <= 0) {
    return { ok: false, error: "Pemasukan bulanan harus berupa angka yang lebih besar dari nol." };
  }
  if (
    typeof monthlyExpense !== "number" ||
    !Number.isFinite(monthlyExpense) ||
    monthlyExpense < 0
  ) {
    return { ok: false, error: "Pengeluaran bulanan harus berupa angka yang tidak negatif." };
  }
  if (typeof targetAmount !== "number" || !Number.isFinite(targetAmount) || targetAmount <= 0) {
    return { ok: false, error: "Target dana harus berupa angka yang lebih besar dari nol." };
  }
  if (
    typeof horizonMonths !== "number" ||
    !Number.isInteger(horizonMonths) ||
    horizonMonths <= 0
  ) {
    return { ok: false, error: "Jangka waktu harus berupa bilangan bulat bulan yang lebih besar dari nol." };
  }

  return {
    ok: true,
    value: { monthlyIncome, monthlyExpense, targetAmount, horizonMonths },
  };
}

/**
 * Hitung ulang fakta finansial di server. LLM tidak pernah menjadi sumber
 * angka; seluruh nominal berasal dari computeGoalBudget.
 */
export function buildActionPlanGrounding(
  input: AiActionPlanInput,
  currentSavings: number,
): ActionPlanGrounding {
  const result = computeGoalBudget({
    ...input,
    currentSavings,
  });

  return {
    monthlyIncome: result.monthlyIncome,
    monthlyExpense: input.monthlyExpense,
    currentSavings,
    targetAmount: input.targetAmount,
    horizonMonths: result.monthsN,
    monthlySavingRequired: result.ditabung,
    needsAmount: result.kebutuhan,
    wantsAmount: result.keinginan,
    feasibility: result.feasibility.severity,
    feasibilityReason: result.feasibility.reason,
    alreadyReached: result.alreadyReached,
  };
}

/** Prompt naratif yang hanya mengizinkan model menjelaskan fakta grounding. */
export function buildActionPlanPrompt(grounding: ActionPlanGrounding): string {
  return `Susun AI Action Plan berbahasa Indonesia dari fakta deterministik berikut.\n\n` +
    `${JSON.stringify(grounding, null, 2)}\n\n` +
    `ATURAN WAJIB:\n` +
    `- Gunakan fakta di atas sebagai satu-satunya sumber angka dan kondisi.\n` +
    `- Jangan menghitung ulang, membuat nominal baru, persentase baru, estimasi return, atau asumsi angka.\n` +
    `- Jangan menyebut ticker, merek, produk keuangan, sekuritas, atau menjanjikan hasil.\n` +
    `- Tulis tindakan perilaku yang konkret. Jika perlu merujuk nominal, gunakan frasa seperti "nominal tabungan yang dihitung sistem", bukan menulis angka baru.\n` +
    `- Sesuaikan urgensi dengan feasibility dan alreadyReached.\n` +
    `- Setiap tindakan harus memiliki alasan yang langsung terhubung ke fakta.\n` +
    `- Actions wajib mencakup minimal satu tindakan untuk 30_days, 90_days, dan 365_days.\n` +
    `- Penuhi JSON Schema. Jangan tambahkan markdown atau teks di luar JSON.`;
}

function requiredText(value: unknown, field: string, maxLength: number): string {
  if (typeof value !== "string") {
    throw new Error(`${field} harus berupa teks.`);
  }
  const trimmed = value.trim();
  if (!trimmed) throw new Error(`${field} tidak boleh kosong.`);
  if (trimmed.length > maxLength) {
    throw new Error(`${field} melebihi batas ${maxLength} karakter.`);
  }
  return trimmed;
}

function boundedStringArray(
  value: unknown,
  field: string,
  min: number,
  max: number,
  itemMaxLength: number,
): string[] {
  if (!Array.isArray(value) || value.length < min || value.length > max) {
    throw new Error(`${field} harus berisi ${min}-${max} item.`);
  }
  return value.map((item, index) =>
    requiredText(item, `${field}[${index}]`, itemMaxLength),
  );
}

function isTimeframe(value: unknown): value is ActionTimeframe {
  return typeof value === "string" && (TIMEFRAMES as readonly string[]).includes(value);
}

function isPriority(value: unknown): value is ActionPriority {
  return typeof value === "string" && (PRIORITIES as readonly string[]).includes(value);
}

function parseAction(value: unknown, index: number): ActionPlanItem {
  if (typeof value !== "object" || value === null) {
    throw new Error(`actions[${index}] harus berupa objek.`);
  }
  const item = value as Record<string, unknown>;
  if (!isTimeframe(item.timeframe)) {
    throw new Error(`actions[${index}].timeframe tidak dikenal.`);
  }
  if (!isPriority(item.priority)) {
    throw new Error(`actions[${index}].priority tidak dikenal.`);
  }
  return {
    timeframe: item.timeframe,
    priority: item.priority,
    action: requiredText(item.action, `actions[${index}].action`, TEXT_LIMITS.action),
    reason: requiredText(item.reason, `actions[${index}].reason`, TEXT_LIMITS.reason),
  };
}

/** Parse dan validasi respons mentah model sebelum mencapai UI. */
export function parseActionPlan(raw: string): AiActionPlan {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    throw new Error("Respons AI bukan JSON yang valid.");
  }

  if (typeof parsed !== "object" || parsed === null) {
    throw new Error("Respons AI harus berupa objek.");
  }
  const value = parsed as Record<string, unknown>;
  if (!Array.isArray(value.actions) || value.actions.length < 3 || value.actions.length > 6) {
    throw new Error("actions harus berisi 3-6 item.");
  }

  const actions = value.actions.map(parseAction);
  const coveredTimeframes = new Set(actions.map((item) => item.timeframe));
  for (const timeframe of TIMEFRAMES) {
    if (!coveredTimeframes.has(timeframe)) {
      throw new Error(`actions wajib mencakup timeframe ${timeframe}.`);
    }
  }

  return {
    summary: requiredText(value.summary, "summary", TEXT_LIMITS.summary),
    primaryFocus: requiredText(
      value.primaryFocus,
      "primaryFocus",
      TEXT_LIMITS.primaryFocus,
    ),
    actions,
    risks: boundedStringArray(value.risks, "risks", 1, 3, TEXT_LIMITS.risk),
    assumptions: boundedStringArray(
      value.assumptions,
      "assumptions",
      1,
      4,
      TEXT_LIMITS.assumption,
    ),
  };
}
