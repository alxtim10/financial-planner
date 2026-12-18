import { describe, expect, it } from "vitest";
import {
  computePortfolioVolatility,
  runMonteCarloSimulation,
} from "./monteCarlo";

describe("Monte Carlo Goal-Achievement Engine", () => {
  it("menghitung volatilitas saham lebih tinggi daripada RDPU", () => {
    const volRdpu = computePortfolioVolatility([{ instrument: "RDPU", percentage: 100 }]);
    const volSaham = computePortfolioVolatility([
      { instrument: "Saham/Indeks", percentage: 100 },
    ]);
    expect(volSaham).toBeGreaterThan(volRdpu * 10);
  });

  it("menghasilkan hasil identik untuk seed yang sama dan persentil terurut monoton", () => {
    const input = {
      presentValue: 10_000_000,
      monthlyContribution: 1_300_000,
      targetAmount: 100_000_000,
      horizonMonths: 60,
      annualReturn: 0.08,
      composition: [
        { instrument: "Saham/Indeks", percentage: 40 },
        { instrument: "SBN", percentage: 40 },
        { instrument: "Emas", percentage: 20 },
      ],
      iterations: 500,
      seed: 123,
    };

    const r1 = runMonteCarloSimulation(input);
    const r2 = runMonteCarloSimulation(input);

    expect(r1).toEqual(r2);
    expect(r1.percentiles.p10).toBeLessThanOrEqual(r1.percentiles.p25);
    expect(r1.percentiles.p25).toBeLessThanOrEqual(r1.percentiles.p50);
    expect(r1.percentiles.p50).toBeLessThanOrEqual(r1.percentiles.p75);
    expect(r1.percentiles.p75).toBeLessThanOrEqual(r1.percentiles.p90);
    expect(r1.timeline[0].month).toBe(0);
    expect(r1.timeline[r1.timeline.length - 1].month).toBe(60);
  });

  it("meningkatkan probabilitas tercapai saat setoran bulanan ditambah", () => {
    const low = runMonteCarloSimulation({
      presentValue: 5_000_000,
      monthlyContribution: 800_000,
      targetAmount: 100_000_000,
      horizonMonths: 60,
      annualReturn: 0.08,
      composition: [{ instrument: "Saham/Indeks", percentage: 60 }, { instrument: "SBN", percentage: 40 }],
    });
    const high = runMonteCarloSimulation({
      presentValue: 5_000_000,
      monthlyContribution: 2_000_000,
      targetAmount: 100_000_000,
      horizonMonths: 60,
      annualReturn: 0.08,
      composition: [{ instrument: "Saham/Indeks", percentage: 60 }, { instrument: "SBN", percentage: 40 }],
    });

    expect(high.successProbability).toBeGreaterThan(low.successProbability);
  });

  it("menolak input numerik tidak valid", () => {
    expect(() =>
      runMonteCarloSimulation({
        presentValue: -1,
        monthlyContribution: 1000,
        targetAmount: 100_000,
        horizonMonths: 12,
        annualReturn: 0.05,
        composition: [{ instrument: "RDPU", percentage: 100 }],
      }),
    ).toThrow();
  });
});
