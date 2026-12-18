import { describe, expect, it } from "vitest";
import { CHAT_TOOL_DECLARATIONS, executeFinancialTool } from "./tools";

describe("deterministic AI financial tools", () => {
  it("mendeklarasikan 3 tool dengan schema JSON yang valid", () => {
    expect(CHAT_TOOL_DECLARATIONS.map((t) => t.name)).toEqual([
      "simulate_investment_goal",
      "simulate_budget_plan",
      "evaluate_emergency_fund",
      "run_monte_carlo_simulation",
    ]);
  });

  it("menjalankan simulate_investment_goal dan mengembalikan angka deterministik", () => {
    const res = executeFinancialTool("simulate_investment_goal", {
      targetAmount: 100_000_000,
      horizonMonths: 60,
      currentSavings: 10_000_000,
      riskProfile: "Moderat",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.annualReturnPercent).toBe(6.5);
    expect(typeof res.data.monthlyContribution).toBe("number");
    expect(res.data.monthlyContribution as number).toBeGreaterThan(1_000_000);
    expect(res.data.monthlyContribution as number).toBeLessThan(1_500_000);
  });

  it("menerapkan selectedInstruments saat disuplai ke simulate_investment_goal", () => {
    const res = executeFinancialTool("simulate_investment_goal", {
      targetAmount: 120_000_000,
      horizonMonths: 72,
      currentSavings: 0,
      riskProfile: "Agresif",
      selectedInstruments: ["Saham/Indeks"],
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.composition).toEqual([
      { instrument: "Saham/Indeks", percentage: 100 },
    ]);
    expect(res.data.annualReturnPercent).toBe(11);
  });

  it("menjalankan simulate_budget_plan beserta trade-off saat anggaran tidak layak", () => {
    const res = executeFinancialTool("simulate_budget_plan", {
      monthlyIncome: 10_000_000,
      monthlyExpense: 6_000_000,
      currentSavings: 0,
      targetAmount: 150_000_000,
      horizonMonths: 12,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect((res.data.feasibility as { severity: string }).severity).toBe(
      "impossible",
    );
    expect(Array.isArray(res.data.tradeOffs)).toBe(true);
    expect((res.data.tradeOffs as unknown[]).length).toBeGreaterThan(0);
  });

  it("menjalankan evaluate_emergency_fund sesuai ambang 3 dan 6 bulan", () => {
    const res = executeFinancialTool("evaluate_emergency_fund", {
      currentSavings: 30_000_000,
      monthlyExpense: 5_000_000,
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.coverageMonths).toBe(6);
    expect(res.data.tier).toBe("ADEQUATE");
    expect(res.data.shortfallAmount).toBe(0);
  });

  it("menolak input tidak valid atau nama tool tak dikenal secara aman", () => {
    const badGoal = executeFinancialTool("simulate_investment_goal", {
      targetAmount: -100,
      horizonMonths: 12,
      currentSavings: 0,
      riskProfile: "Moderat",
    });
    expect(badGoal.ok).toBe(false);

    const unknown = executeFinancialTool("predict_stock_price", {});
    expect(unknown.ok).toBe(false);
  });

  it("menjalankan run_monte_carlo_simulation untuk probabilitas pasar", () => {
    const res = executeFinancialTool("run_monte_carlo_simulation", {
      targetAmount: 100_000_000,
      horizonMonths: 60,
      currentSavings: 10_000_000,
      monthlyContribution: 1_500_000,
      riskProfile: "Moderat",
    });

    expect(res.ok).toBe(true);
    if (!res.ok) return;
    expect(res.data.iterations).toBe(1000);
    expect(res.data.successProbabilityPercent).toBeGreaterThan(50);
    expect((res.data.percentiles as { p50: number }).p50).toBeGreaterThan(0);
  });
});
