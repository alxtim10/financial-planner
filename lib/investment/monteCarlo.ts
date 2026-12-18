import type { AllocationSlice } from "@/types/finance";
import { instrumentToCategory, type InstrumentCategory } from "./allocation";

export interface MonteCarloInput {
  presentValue: number;
  monthlyContribution: number;
  targetAmount: number;
  horizonMonths: number;
  annualReturn: number;
  composition: AllocationSlice[];
  /** Jumlah jalur simulasi (default 1000, rentang aman 100..5000). */
  iterations?: number;
  /** Seed PRNG agar hasil deterministik dan dapat direproduksi. */
  seed?: number;
}

export interface MonteCarloTimelinePoint {
  month: number;
  p10: number;
  p50: number;
  p90: number;
  contributed: number;
}

export interface MonteCarloResult {
  iterations: number;
  portfolioVolatility: number;
  successProbability: number;
  percentiles: {
    p10: number;
    p25: number;
    p50: number;
    p75: number;
    p90: number;
  };
  timeline: MonteCarloTimelinePoint[];
}

const CATEGORY_ORDER: readonly InstrumentCategory[] = [
  "RDPU",
  "Deposito/SBN",
  "RDPT",
  "Emas",
  "Saham/Indeks",
];

/** Volatilitas tahunan historis per kategori aset Indonesia (desimal). */
export const CATEGORY_VOLATILITY: Record<InstrumentCategory, number> = {
  RDPU: 0.012,
  "Deposito/SBN": 0.035,
  RDPT: 0.055,
  Emas: 0.14,
  "Saham/Indeks": 0.2,
};

/** Matriks korelasi simetris 5x5 sesuai urutan CATEGORY_ORDER. */
const CORRELATION_MATRIX: readonly (readonly number[])[] = [
  [1.0, 0.25, 0.2, 0.0, 0.05],
  [0.25, 1.0, 0.65, 0.05, 0.15],
  [0.2, 0.65, 1.0, 0.1, 0.25],
  [0.0, 0.05, 0.1, 1.0, -0.05],
  [0.05, 0.15, 0.25, -0.05, 1.0],
];

/**
 * Menghitung volatilitas tahunan portofolio dari bobot alokasi dan matriks
 * korelasi antar kategori aset: sqrt(w^T * Sigma * w).
 */
export function computePortfolioVolatility(composition: AllocationSlice[]): number {
  if (!Array.isArray(composition) || composition.length === 0) {
    return 0.06;
  }

  const weights = [0, 0, 0, 0, 0];
  let totalPct = 0;

  for (const slice of composition) {
    if (!Number.isFinite(slice.percentage) || slice.percentage <= 0) continue;
    const cat = instrumentToCategory(slice.instrument) ?? "RDPT";
    const idx = CATEGORY_ORDER.indexOf(cat);
    if (idx >= 0) {
      weights[idx] += slice.percentage;
      totalPct += slice.percentage;
    }
  }

  if (totalPct <= 0) return 0.06;
  for (let i = 0; i < weights.length; i++) {
    weights[i] /= totalPct;
  }

  let variance = 0;
  for (let i = 0; i < weights.length; i++) {
    if (weights[i] === 0) continue;
    const sigmaI = CATEGORY_VOLATILITY[CATEGORY_ORDER[i]];
    for (let j = 0; j < weights.length; j++) {
      if (weights[j] === 0) continue;
      const sigmaJ = CATEGORY_VOLATILITY[CATEGORY_ORDER[j]];
      variance += weights[i] * weights[j] * sigmaI * sigmaJ * CORRELATION_MATRIX[i][j];
    }
  }

  return Math.sqrt(Math.max(0, variance));
}

/** PRNG deterministik Mulberry32 untuk simulasi stokastik yang reproduksibel. */
function createSeededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Transformasi Box-Muller untuk membangkitkan variabel acak normal baku Z ~ N(0, 1). */
function sampleStandardNormal(rand: () => number): number {
  const u1 = Math.max(1e-12, rand());
  const u2 = rand();
  return Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
}

function getPercentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = (p / 100) * (sorted.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sorted[lo];
  const frac = idx - lo;
  return sorted[lo] * (1 - frac) + sorted[hi] * frac;
}

/** Pilih indeks bulan untuk timeline grafik (maks ~20 titik, selalu sertakan 0 & akhir). */
function buildSampledMonths(horizonMonths: number): Set<number> {
  const set = new Set<number>([0, horizonMonths]);
  const step = Math.max(1, Math.ceil(horizonMonths / 18));
  for (let m = step; m < horizonMonths; m += step) {
    set.add(m);
  }
  return set;
}

/**
 * Simulasi Monte Carlo berbasis Geometric Brownian Motion (GBM) bulanan untuk
 * memperkirakan probabilitas tercapainya target dana beserta pita P10/P50/P90.
 */
export function runMonteCarloSimulation(input: MonteCarloInput): MonteCarloResult {
  const {
    presentValue,
    monthlyContribution,
    targetAmount,
    horizonMonths,
    annualReturn,
    composition,
    iterations: rawIterations = 1000,
    seed = 42,
  } = input;

  if (!Number.isFinite(presentValue) || presentValue < 0) {
    throw new Error("presentValue harus berupa angka non-negatif.");
  }
  if (!Number.isFinite(monthlyContribution) || monthlyContribution < 0) {
    throw new Error("monthlyContribution harus berupa angka non-negatif.");
  }
  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    throw new Error("targetAmount harus berupa angka positif.");
  }
  if (!Number.isInteger(horizonMonths) || horizonMonths <= 0) {
    throw new Error("horizonMonths harus berupa bilangan bulat positif.");
  }
  if (!Number.isFinite(annualReturn) || annualReturn < 0) {
    throw new Error("annualReturn harus berupa angka non-negatif.");
  }

  const iterations = Math.min(5000, Math.max(100, Math.round(rawIterations)));
  const sigma = computePortfolioVolatility(composition);
  const dt = 1 / 12;
  const drift = (annualReturn - 0.5 * sigma * sigma) * dt;
  const volStep = sigma * Math.sqrt(dt);

  const rand = createSeededRandom(seed);
  const sampledMonths = buildSampledMonths(horizonMonths);
  const snapshots = new Map<number, number[]>();
  for (const m of sampledMonths) {
    snapshots.set(m, new Array<number>(iterations));
  }

  const finalValues = new Array<number>(iterations);
  let successCount = 0;

  for (let iter = 0; iter < iterations; iter++) {
    let value = presentValue;
    const initBucket = snapshots.get(0);
    if (initBucket) initBucket[iter] = value;

    for (let month = 1; month <= horizonMonths; month++) {
      const z = sampleStandardNormal(rand);
      const growthFactor = Math.exp(drift + volStep * z);
      value = Math.max(0, value * growthFactor + monthlyContribution);

      const bucket = snapshots.get(month);
      if (bucket) bucket[iter] = value;
    }

    finalValues[iter] = value;
    if (value >= targetAmount) {
      successCount += 1;
    }
  }

  const sortedFinal = [...finalValues].sort((a, b) => a - b);

  const timeline: MonteCarloTimelinePoint[] = Array.from(sampledMonths)
    .sort((a, b) => a - b)
    .map((month) => {
      const arr = [...(snapshots.get(month) ?? [0])].sort((a, b) => a - b);
      return {
        month,
        p10: Math.round(getPercentile(arr, 10)),
        p50: Math.round(getPercentile(arr, 50)),
        p90: Math.round(getPercentile(arr, 90)),
        contributed: Math.round(presentValue + monthlyContribution * month),
      };
    });

  return {
    iterations,
    portfolioVolatility: sigma,
    successProbability: successCount / iterations,
    percentiles: {
      p10: Math.round(getPercentile(sortedFinal, 10)),
      p25: Math.round(getPercentile(sortedFinal, 25)),
      p50: Math.round(getPercentile(sortedFinal, 50)),
      p75: Math.round(getPercentile(sortedFinal, 75)),
      p90: Math.round(getPercentile(sortedFinal, 90)),
    },
    timeline,
  };
}
