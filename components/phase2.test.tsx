import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import MonteCarloCard from "@/components/investment/MonteCarloCard";
import RiskSurvey from "@/components/investment/RiskSurvey";
import PlannerWhatIfCard from "@/components/planner/PlannerWhatIfCard";

describe("komponen Fase 2: Monte Carlo, What-If, dan Prefill Survei", () => {
  it("merender MonteCarloCard dengan Fan Chart SVG, P10/P50/P90, dan slider What-If", () => {
    render(
      <MonteCarloCard
        targetAmount={100_000_000}
        horizonMonths={60}
        presentValue={10_000_000}
        monthlyContribution={1_300_000}
        annualReturn={0.075}
        composition={[
          { instrument: "Saham/Indeks", percentage: 40 },
          { instrument: "SBN", percentage: 40 },
          { instrument: "Emas", percentage: 20 },
        ]}
      />,
    );

    expect(
      screen.getByRole("region", { name: "Simulasi probabilitas Monte Carlo" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("img")).toBeInTheDocument();
    expect(screen.getByText("Pesimis (P10)")).toBeInTheDocument();
    expect(screen.getByText("Median (P50)")).toBeInTheDocument();
    expect(screen.getByText("Optimis (P90)")).toBeInTheDocument();

    // Ubah slider setoran bulanan → muncul tombol Reset simulasi.
    const slider = screen.getByLabelText("Simulasi setoran bulanan");
    fireEvent.change(slider, { target: { value: "2000000" } });
    expect(screen.getByRole("button", { name: /Reset simulasi/i })).toBeInTheDocument();
  });

  it("merender PlannerWhatIfCard dan memanggil onApplyScenario saat diterapkan", async () => {
    const user = userEvent.setup();
    const onApply = vi.fn();

    render(
      <PlannerWhatIfCard
        monthlyIncome={15_000_000}
        monthlyExpense={7_000_000}
        currentSavings={10_000_000}
        targetAmount={120_000_000}
        horizonMonths={24}
        onApplyScenario={onApply}
      />,
    );

    expect(
      screen.getByRole("region", { name: "Simulator What-If Planner" }),
    ).toBeInTheDocument();

    const horizonSlider = screen.getByLabelText("Ubah jangka waktu bulan");
    fireEvent.change(horizonSlider, { target: { value: "48" } });

    const applyBtn = screen.getByRole("button", { name: /Terapkan ke rencana/i });
    await user.click(applyBtn);

    expect(onApply).toHaveBeenCalledWith({
      targetAmount: 120_000_000,
      horizonMonths: 48,
      monthlyExpense: 7_000_000,
    });
  });

  it("mem-prefill RiskSurvey saat initialAnswers valid diberikan", async () => {
    const user = userEvent.setup();
    const onComplete = vi.fn();

    render(
      <RiskSurvey
        initialAnswers={[2, 2, 2, 2, 2]}
        savedProfileLabel="Moderat"
        onComplete={onComplete}
      />,
    );

    expect(screen.getByText(/5\/5 pertanyaan terjawab/)).toBeInTheDocument();
    expect(
      screen.getByText(/Jawaban survei terakhir dimuat otomatis/),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Lihat rekomendasi/i }));
    expect(onComplete).toHaveBeenCalledWith({
      answers: [2, 2, 2, 2, 2],
      selectedInstruments: [],
    });
  });
});
