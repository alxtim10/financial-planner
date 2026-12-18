import type { RiskProfile } from "@/types/finance";
import { optimizePortfolioFallback, parseExpensesFallback } from "./fallback";
import type {
  MarkowitzOptimizationResult,
  ParsedExpensesResult,
} from "./types";

const ML_TIMEOUT_MS = 2500;

function getMlServiceUrl(): string | null {
  const raw = process.env.ML_SERVICE_URL?.trim();
  if (!raw) return null;
  return raw.replace(/\/+$/, "");
}

/**
 * Memanggil Python FastAPI `/v1/optimize-portfolio` bila `ML_SERVICE_URL` aktif,
 * dengan graceful fallback ke implementasi TypeScript murni bila timeout/error.
 */
export async function optimizePortfolioWithMl(params: {
  riskProfile: RiskProfile;
  horizonMonths: number;
  selectedInstruments?: string[];
}): Promise<MarkowitzOptimizationResult> {
  const baseUrl = getMlServiceUrl();
  if (baseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ML_TIMEOUT_MS);
      try {
        const res = await fetch(`${baseUrl}/v1/optimize-portfolio`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(params),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as Omit<MarkowitzOptimizationResult, "source">;
          if (Array.isArray(data.composition) && data.composition.length > 0) {
            return { ...data, source: "python-ml-service" };
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Jatuh mulus ke fallback lokal agar UX tidak terganggu.
    }
  }

  return optimizePortfolioFallback(params);
}

/**
 * Memanggil Python FastAPI `/v1/parse-expenses` bila `ML_SERVICE_URL` aktif,
 * dengan graceful fallback ke parser TypeScript murni.
 */
export async function parseExpensesWithMl(
  text: string,
): Promise<ParsedExpensesResult> {
  const baseUrl = getMlServiceUrl();
  if (baseUrl) {
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), ML_TIMEOUT_MS);
      try {
        const res = await fetch(`${baseUrl}/v1/parse-expenses`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ text }),
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as Omit<ParsedExpensesResult, "source">;
          if (Array.isArray(data.items)) {
            return { ...data, source: "python-ml-service" };
          }
        }
      } finally {
        clearTimeout(timer);
      }
    } catch {
      // Fallback mulus ke TypeScript parser.
    }
  }

  return parseExpensesFallback(text);
}
