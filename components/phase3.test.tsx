import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import MarkowitzCompareCard from "@/components/investment/MarkowitzCompareCard";
import ProfileForm from "@/components/profile/ProfileForm";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
  }),
}));

describe("komponen Fase 3: Markowitz Optimizer & Indonesian NLP Profile", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("merender MarkowitzCompareCard dan menampilkan hasil perbandingan + Efficient Frontier", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          composition: [
            { instrument: "RDPU", percentage: 20 },
            { instrument: "RDPT", percentage: 50 },
            { instrument: "Saham/Indeks", percentage: 30 },
          ],
          expectedReturn: 0.08,
          volatility: 0.072,
          sharpeRatio: 0.45,
          efficientFrontier: [
            { volatility: 0.012, expectedReturn: 0.0475, sharpeRatio: 0 },
            { volatility: 0.072, expectedReturn: 0.08, sharpeRatio: 0.45 },
          ],
          source: "python-ml-service",
          cached: false,
        }),
        { status: 200 },
      ),
    );

    render(
      <MarkowitzCompareCard
        riskProfile="Moderat"
        horizonMonths={60}
        ruleComposition={[
          { instrument: "RDPU", percentage: 50 },
          { instrument: "Emas/SBN Ritel", percentage: 50 },
        ]}
        ruleAnnualReturn={0.065}
      />,
    );

    await user.click(
      screen.getByRole("button", { name: /Bandingkan dengan Markowitz/i }),
    );

    await waitFor(() => {
      expect(screen.getByText(/Python FastAPI \+ SciPy/i)).toBeInTheDocument();
    });
    expect(screen.getByRole("img")).toBeInTheDocument();
  });

  it("menganalisis catatan Bahasa Indonesia di ProfileForm dan menerapkannya ke field form", async () => {
    const user = userEvent.setup();
    vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          items: [
            {
              raw: "gaji 15jt",
              label: "gaji",
              amount: 15_000_000,
              monthlyEquivalent: 15_000_000,
              isAnnual: false,
              category: "pemasukan",
              confidence: 0.9,
            },
            {
              raw: "makan 2.5jt",
              label: "makan",
              amount: 2_500_000,
              monthlyEquivalent: 2_500_000,
              isAnnual: false,
              category: "kebutuhan",
              confidence: 0.88,
            },
            {
              raw: "tabungan 30jt",
              label: "tabungan",
              amount: 30_000_000,
              monthlyEquivalent: 30_000_000,
              isAnnual: false,
              category: "tabungan",
              confidence: 0.92,
            },
          ],
          suggestedIncome: 15_000_000,
          suggestedExpense: 2_500_000,
          suggestedSavings: 30_000_000,
          source: "ts-fallback",
        }),
        { status: 200 },
      ),
    );

    render(<ProfileForm />);

    const textarea = screen.getByLabelText("Catatan keuangan Bahasa Indonesia");
    await user.type(textarea, "gaji 15jt, makan 2.5jt, tabungan 30jt");
    await user.click(screen.getByRole("button", { name: /Analisis catatan/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Terapkan ke form/i })).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: /Terapkan ke form/i }));

    expect(screen.getByLabelText("Pemasukan bulanan")).toHaveValue("15.000.000");
    expect(screen.getByLabelText("Pengeluaran bulanan")).toHaveValue("2.500.000");
    expect(screen.getByLabelText("Tabungan saat ini")).toHaveValue("30.000.000");
  });
});
