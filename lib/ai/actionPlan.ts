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

export type GuardrailViolationCode =
  | "POLICY_PRODUCT_OR_TICKER"
  | "POLICY_GUARANTEED_RETURN"
  | "GROUNDING_UNVERIFIED_NUMBER";

export interface GuardrailViolation {
  code: GuardrailViolationCode;
  field: string;
  detail: string;
}

export interface GuardrailCheckResult {
  passed: boolean;
  violations: GuardrailViolation[];
}

const FORBIDDEN_TICKER_OR_BRAND_RE =
  /\b(BBCA|BBRI|BMRI|BBNI|TLKM|ASII|GOTO|BREN|CUAN|AMMN|ADRO|ANTM|BTC|ETH|SOL|USDT|XRP|DOGE|BIBIT|BAREKSA|STOCKBIT|AJAIB|PLUANG|INDODAX|BINANCE|PINTU|TRIV|IPOT)\b/i;

const FORBIDDEN_GUARANTEE_RE =
  /\b(pasti\s+untung|dijamin\s+untung|return\s+pasti|imbal\s+hasil\s+pasti|bebas\s+risiko|tanpa\s+risiko|cuan\s+pasti|jaminan\s+keuntungan|100%\s+untung)\b/i;

const RUPIAH_MENTION_RE =
  /Rp\.?\s*([0-9]+(?:[.,][0-9]+)*)(?:\s*(juta|jt|miliar|m|ribu|rb)\b)?/gi;

const PERCENT_MENTION_RE = /([0-9]+(?:[.,][0-9]+)?)\s*%/g;

function parseIndonesianNumber(raw: string, unit?: string): number | null {
  const withoutTrailingDecimals = raw.replace(/,00$/, "");
  // Jika ada titik sebagai pemisah ribuan (mis. 10.000.000), buang seluruh titik.
  const normalized = withoutTrailingDecimals.includes(".") && !withoutTrailingDecimals.includes(",")
    ? withoutTrailingDecimals.replace(/\./g, "")
    : withoutTrailingDecimals.replace(/\./g, "").replace(",", ".");
  const base = Number(normalized);
  if (!Number.isFinite(base)) return null;

  const u = unit?.toLowerCase();
  if (u === "juta" || u === "jt") return base * 1_000_000;
  if (u === "miliar" || u === "m") return base * 1_000_000_000;
  if (u === "ribu" || u === "rb") return base * 1_000;
  return base;
}

function buildAllowedGroundingSets(grounding: ActionPlanGrounding) {
  const amounts = [
    grounding.monthlyIncome,
    grounding.monthlyExpense,
    grounding.currentSavings,
    grounding.targetAmount,
    grounding.monthlySavingRequired,
    grounding.needsAmount,
    grounding.wantsAmount,
    Math.round(grounding.monthlySavingRequired),
    Math.round(grounding.needsAmount),
    Math.round(grounding.wantsAmount),
  ].filter((n) => Number.isFinite(n));

  const income = grounding.monthlyIncome > 0 ? grounding.monthlyIncome : 1;
  const percents = [
    0,
    5,
    65,
    100,
    (grounding.monthlySavingRequired / income) * 100,
    (grounding.needsAmount / income) * 100,
    (grounding.wantsAmount / income) * 100,
  ].filter((n) => Number.isFinite(n));

  return { amounts, percents };
}

function isAllowedAmount(value: number, allowed: number[]): boolean {
  return allowed.some((ref) => Math.abs(value - ref) <= Math.max(100, Math.abs(ref) * 0.01));
}

function isAllowedPercent(value: number, allowed: number[]): boolean {
  return allowed.some((ref) => Math.abs(value - ref) <= 0.6);
}

/**
 * Verifier programatis atas isi narasi AI Action Plan terhadap kebijakan
 * produk (tanpa ticker/merek/janji untung) dan fakta numerik grounding.
 */
export function verifyActionPlanGuardrails(
  plan: AiActionPlan,
  grounding: ActionPlanGrounding,
): GuardrailCheckResult {
  const violations: GuardrailViolation[] = [];
  const { amounts, percents } = buildAllowedGroundingSets(grounding);

  const entries: Array<{ field: string; text: string }> = [
    { field: "summary", text: plan.summary },
    { field: "primaryFocus", text: plan.primaryFocus },
    ...plan.actions.flatMap((item, index) => [
      { field: `actions[${index}].action`, text: item.action },
      { field: `actions[${index}].reason`, text: item.reason },
    ]),
    ...plan.risks.map((text, index) => ({ field: `risks[${index}]`, text })),
    ...plan.assumptions.map((text, index) => ({ field: `assumptions[${index}]`, text })),
  ];

  for (const { field, text } of entries) {
    const tickerMatch = text.match(FORBIDDEN_TICKER_OR_BRAND_RE);
    if (tickerMatch) {
      violations.push({
        code: "POLICY_PRODUCT_OR_TICKER",
        field,
        detail: `Menyebut merek/ticker/aset terlarang: "${tickerMatch[0]}".`,
      });
    }

    const guaranteeMatch = text.match(FORBIDDEN_GUARANTEE_RE);
    if (guaranteeMatch) {
      violations.push({
        code: "POLICY_GUARANTEED_RETURN",
        field,
        detail: `Mengandung klaim jaminan keuntungan/bebas risiko: "${guaranteeMatch[0]}".`,
      });
    }

    RUPIAH_MENTION_RE.lastIndex = 0;
    let rpMatch: RegExpExecArray | null;
    while ((rpMatch = RUPIAH_MENTION_RE.exec(text)) !== null) {
      const parsed = parseIndonesianNumber(rpMatch[1], rpMatch[2]);
      if (parsed !== null && !isAllowedAmount(parsed, amounts)) {
        violations.push({
          code: "GROUNDING_UNVERIFIED_NUMBER",
          field,
          detail: `Nominal "${rpMatch[0]}" tidak cocok dengan fakta grounding.`,
        });
      }
    }

    PERCENT_MENTION_RE.lastIndex = 0;
    let pctMatch: RegExpExecArray | null;
    while ((pctMatch = PERCENT_MENTION_RE.exec(text)) !== null) {
      const parsed = Number(pctMatch[1].replace(",", "."));
      if (Number.isFinite(parsed) && !isAllowedPercent(parsed, percents)) {
        violations.push({
          code: "GROUNDING_UNVERIFIED_NUMBER",
          field,
          detail: `Persentase "${pctMatch[0]}" tidak cocok dengan fakta grounding.`,
        });
      }
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Susun prompt perbaikan untuk 1x self-correction pass (critic -> repair)
 * ketika respons pertama gagal parser atau melanggar guardrail.
 */
export function buildActionPlanRepairPrompt(
  grounding: ActionPlanGrounding,
  previousRawResponse: string,
  violations: readonly string[],
): string {
  return (
    `${buildActionPlanPrompt(grounding)}\n\n` +
    `PERBAIKAN WAJIB: Respons sebelumnya ditolak karena pelanggaran berikut:\n` +
    violations.map((v) => `- ${v}`).join("\n") +
    `\n\nRespons sebelumnya (perbaiki agar patuh 100%):\n${previousRawResponse.slice(0, 1500)}`
  );
}
