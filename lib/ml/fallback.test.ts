import { describe, expect, it } from "vitest";
import { optimizePortfolioFallback, parseExpensesFallback } from "./fallback";

describe("ML TypeScript fallback", () => {
  it("menghasilkan komposisi Markowitz yang berjumlah 100% beserta Efficient Frontier", () => {
    for (const profile of ["Konservatif", "Moderat", "Agresif"] as const) {
      const res = optimizePortfolioFallback({
        riskProfile: profile,
        horizonMonths: 60,
      });
      const sum = res.composition.reduce((s, c) => s + c.percentage, 0);
      expect(sum).toBe(100);
      expect(res.volatility).toBeGreaterThan(0);
      expect(res.efficientFrontier.length).toBeGreaterThan(0);
      expect(res.source).toBe("ts-fallback");
    }
  });

  it("mengekstrak gaji, cicilan, pengeluaran tahunan /12, dan tabungan dari catatan Indonesia", () => {
    const res = parseExpensesFallback(
      "gaji 15jt, cicilan KPR 4.2jt, makan 2.5jt, pajak motor 600rb/tahun, tabungan 30jt",
    );

    expect(res.suggestedIncome).toBe(15_000_000);
    expect(res.suggestedExpense).toBe(6_750_000);
    expect(res.suggestedSavings).toBe(30_000_000);
    expect(res.items).toHaveLength(5);
    expect(res.source).toBe("ts-fallback");
  });
});
