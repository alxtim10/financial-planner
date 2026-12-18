import type { AllocationSlice, RiskProfile } from "@/types/finance";
import {
  CATEGORY_VOLATILITY,
  computePortfolioVolatility,
} from "@/lib/investment/monteCarlo";
import { type InstrumentCategory } from "@/lib/investment/allocation";
import type {
  ExpenseCategory,
  FrontierPoint,
  MarkowitzOptimizationResult,
  ParsedExpenseItem,
  ParsedExpensesResult,
} from "./types";

const ASSET_CLASSES: readonly InstrumentCategory[] = [
  "RDPU",
  "Deposito/SBN",
  "RDPT",
  "Emas",
  "Saham/Indeks",
];

const ASSET_RETURNS: Record<InstrumentCategory, number> = {
  RDPU: 0.0475,
  "Deposito/SBN": 0.06,
  RDPT: 0.075,
  Emas: 0.07,
  "Saham/Indeks": 0.11,
};

const RISK_FREE_RATE = 0.0475;

function portfolioStats(composition: AllocationSlice[]): {
  expectedReturn: number;
  volatility: number;
  sharpeRatio: number;
} {
  let expectedReturn = 0;
  for (const s of composition) {
    const ret = ASSET_RETURNS[s.instrument as InstrumentCategory] ?? 0.06;
    expectedReturn += (s.percentage / 100) * ret;
  }
  const volatility = computePortfolioVolatility(composition);
  const sharpeRatio =
    volatility > 1e-6 ? (expectedReturn - RISK_FREE_RATE) / volatility : 0;
  return { expectedReturn, volatility, sharpeRatio };
}

function generateSimplexCandidates(k: number, step = 10): number[][] {
  const results: number[][] = [];
  function dfs(idx: number, remaining: number, current: number[]) {
    if (idx === k - 1) {
      results.push([...current, remaining]);
      return;
    }
    for (let v = 0; v <= remaining; v += step) {
      current.push(v);
      dfs(idx + 1, remaining - v, current);
      current.pop();
    }
  }
  dfs(0, 100, []);
  return results;
}

/**
 * Fallback TypeScript murni untuk optimasi Markowitz ketika microservice
 * Python (`ML_SERVICE_URL`) tidak diset atau sedang tidak aktif.
 */
export function optimizePortfolioFallback(params: {
  riskProfile: RiskProfile;
  horizonMonths: number;
  selectedInstruments?: string[];
}): MarkowitzOptimizationResult {
  const { riskProfile, horizonMonths, selectedInstruments } = params;

  let active: InstrumentCategory[];
  if (selectedInstruments && selectedInstruments.length > 0) {
    const filtered = ASSET_CLASSES.filter((c) => selectedInstruments.includes(c));
    active = filtered.length > 0 ? filtered : [...ASSET_CLASSES];
  } else if (horizonMonths < 24) {
    active = ["RDPU", "Deposito/SBN"];
  } else {
    active = [...ASSET_CLASSES];
  }

  const step = active.length <= 3 ? 5 : 10;
  const candidates = generateSimplexCandidates(active.length, step);

  let bestComposition: AllocationSlice[] = [{ instrument: active[0], percentage: 100 }];
  let bestScore = -Infinity;
  const allPoints: FrontierPoint[] = [];

  for (const weights of candidates) {
    const comp: AllocationSlice[] = [];
    let sahamPct = 0;
    let maxSingle = 0;
    for (let i = 0; i < active.length; i++) {
      if (weights[i] > 0) {
        comp.push({ instrument: active[i], percentage: weights[i] });
        if (active[i] === "Saham/Indeks") sahamPct = weights[i];
        if (weights[i] > maxSingle) maxSingle = weights[i];
      }
    }

    const stats = portfolioStats(comp);
    allPoints.push({
      volatility: Number(stats.volatility.toFixed(4)),
      expectedReturn: Number(stats.expectedReturn.toFixed(4)),
      sharpeRatio: Number(stats.sharpeRatio.toFixed(2)),
    });

    // Terapkan batas profil risiko serupa dengan optimizer Python.
    if (active.length > 1) {
      if (riskProfile === "Konservatif" && sahamPct > 25) continue;
      if (riskProfile === "Moderat" && maxSingle > 60) continue;
      if (riskProfile === "Agresif" && maxSingle > 75) continue;
    }

    let score: number;
    if (riskProfile === "Konservatif") {
      score = -(stats.volatility * stats.volatility) + 0.1 * stats.expectedReturn;
    } else if (riskProfile === "Agresif") {
      score = stats.expectedReturn - 0.35 * (stats.volatility * stats.volatility);
    } else {
      score = stats.sharpeRatio;
    }

    if (score > bestScore) {
      bestScore = score;
      bestComposition = comp;
    }
  }

  const bestStats = portfolioStats(bestComposition);

  // Ambil amplop upper-left untuk 10 titik Efficient Frontier.
  const sortedByVol = [...allPoints].sort((a, b) => a.volatility - b.volatility);
  const frontier: FrontierPoint[] = [];
  let maxReturnSoFar = -Infinity;
  for (const pt of sortedByVol) {
    if (pt.expectedReturn >= maxReturnSoFar - 0.0005) {
      maxReturnSoFar = Math.max(maxReturnSoFar, pt.expectedReturn);
      frontier.push(pt);
    }
  }
  const sampledFrontier =
    frontier.length > 12
      ? frontier.filter(
          (_, idx) =>
            idx === 0 ||
            idx === frontier.length - 1 ||
            idx % Math.ceil(frontier.length / 10) === 0,
        )
      : frontier;

  return {
    composition: bestComposition,
    expectedReturn: Number(bestStats.expectedReturn.toFixed(4)),
    volatility: Number(bestStats.volatility.toFixed(4)),
    sharpeRatio: Number(bestStats.sharpeRatio.toFixed(2)),
    efficientFrontier:
      sampledFrontier.length > 0
        ? sampledFrontier
        : [
            {
              volatility: Number(
                (CATEGORY_VOLATILITY[active[0]] ?? 0.05).toFixed(4),
              ),
              expectedReturn: Number(bestStats.expectedReturn.toFixed(4)),
              sharpeRatio: Number(bestStats.sharpeRatio.toFixed(2)),
            },
          ],
    source: "ts-fallback",
    cached: false,
  };
}

const AMOUNT_RE =
  /(?:rp\.?\s*)?(\d+(?:[.,]\d+)?(?:\.\d{3})*)\s*(miliar|m|juta|jt|ribu|rb)?/i;
const ANNUAL_RE = /(\/\s*tahun|per\s+tahun|tahunan)/i;

const KEYWORD_RULES: Array<{ category: ExpenseCategory; keywords: string[] }> = [
  {
    category: "pemasukan",
    keywords: ["gaji", "penghasilan", "pendapatan", "honor", "bonus", "pemasukan", "omzet"],
  },
  {
    category: "tabungan",
    keywords: ["tabungan", "saldo", "simpanan", "dana darurat", "deposito"],
  },
  {
    category: "cicilan",
    keywords: ["cicilan", "angsuran", "kpr", "kredit", "pinjaman", "utang"],
  },
  {
    category: "pengeluaran_tahunan",
    keywords: ["pajak", "pbb", "stnk", "tahunan", "uang pangkal", "servis"],
  },
  {
    category: "keinginan",
    keywords: ["kopi", "nongkrong", "hiburan", "netflix", "streaming", "liburan", "hobi", "jajan"],
  },
  {
    category: "kebutuhan",
    keywords: ["makan", "belanja", "listrik", "air", "internet", "kost", "sewa", "kontrak", "bensin", "transport", "bpjs"],
  },
];

function extractIndonesianAmount(clause: string): number | null {
  const m = clause.match(AMOUNT_RE);
  if (!m) return null;
  const raw = m[1];
  const unit = (m[2] ?? "").toLowerCase();

  let normalized: string;
  if (raw.includes(".") && !raw.includes(",")) {
    const parts = raw.split(".");
    normalized =
      parts.length > 1 && parts.slice(1).every((p) => p.length === 3)
        ? parts.join("")
        : raw;
  } else {
    normalized = raw.replace(/\./g, "").replace(",", ".");
  }

  const base = Number(normalized);
  if (!Number.isFinite(base) || base <= 0) return null;

  let mult = 1;
  if (unit === "miliar" || unit === "m") mult = 1_000_000_000;
  else if (unit === "juta" || unit === "jt") mult = 1_000_000;
  else if (unit === "ribu" || unit === "rb") mult = 1_000;

  return Math.round(base * mult);
}

/**
 * Fallback TypeScript untuk ekstraksi catatan keuangan Bahasa Indonesia ketika
 * Python NLP microservice tidak aktif.
 */
export function parseExpensesFallback(text: string): ParsedExpensesResult {
  const clauses = text
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const items: ParsedExpenseItem[] = [];
  let suggestedIncome = 0;
  let suggestedExpense = 0;
  let suggestedSavings = 0;

  for (const clause of clauses) {
    const amount = extractIndonesianAmount(clause);
    if (!amount) continue;

    const label =
      clause
        .replace(AMOUNT_RE, "")
        .replace(ANNUAL_RE, "")
        .replace(/^[\s:-]+|[\s:-]+$/g, "") || clause;

    const lower = label.toLowerCase();
    let category: ExpenseCategory = "kebutuhan";
    let confidence = 0.65;

    for (const rule of KEYWORD_RULES) {
      if (rule.keywords.some((kw) => lower.includes(kw))) {
        category = rule.category;
        confidence = 0.88;
        break;
      }
    }

    const isAnnual = ANNUAL_RE.test(clause) || category === "pengeluaran_tahunan";
    const monthlyEquivalent =
      isAnnual && category !== "pemasukan" && category !== "tabungan"
        ? Math.round(amount / 12)
        : amount;

    if (category === "pemasukan") suggestedIncome += monthlyEquivalent;
    else if (category === "tabungan") suggestedSavings += monthlyEquivalent;
    else suggestedExpense += monthlyEquivalent;

    items.push({
      raw: clause,
      label,
      amount,
      monthlyEquivalent,
      isAnnual,
      category,
      confidence,
    });
  }

  return {
    items,
    suggestedIncome,
    suggestedExpense,
    suggestedSavings,
    source: "ts-fallback",
  };
}
