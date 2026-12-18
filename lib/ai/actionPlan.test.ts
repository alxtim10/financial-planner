import { describe, expect, it } from "vitest";
import {
  buildActionPlanGrounding,
  buildActionPlanPrompt,
  parseActionPlan,
  validateActionPlanInput,
} from "./actionPlan";

const validInput = {
  monthlyIncome: 15_000_000,
  monthlyExpense: 8_000_000,
  targetAmount: 100_000_000,
  horizonMonths: 36,
};

const validPlan = {
  summary: "Rencana dapat dijalankan dengan disiplin anggaran.",
  primaryFocus: "Menjaga konsistensi tabungan bulanan.",
  actions: [
    {
      timeframe: "30_days",
      priority: "high",
      action: "Pisahkan tabungan segera setelah menerima pemasukan.",
      reason: "Kebiasaan otomatis membantu menjaga rencana tetap berjalan.",
    },
    {
      timeframe: "90_days",
      priority: "medium",
      action: "Tinjau pengeluaran rutin dan ruang untuk keinginan.",
      reason: "Evaluasi berkala menjaga alokasi sesuai kondisi aktual.",
    },
    {
      timeframe: "365_days",
      priority: "medium",
      action: "Evaluasi kemajuan tujuan dan perbarui profil.",
      reason: "Perubahan kondisi dapat memengaruhi kelayakan rencana.",
    },
  ],
  risks: ["Pengeluaran aktual meningkat."],
  assumptions: ["Pemasukan relatif stabil."],
};

describe("validateActionPlanInput", () => {
  it("menerima input Planner yang valid", () => {
    expect(validateActionPlanInput(validInput)).toEqual({ ok: true, value: validInput });
  });

  it.each([
    [{ ...validInput, monthlyIncome: 0 }],
    [{ ...validInput, monthlyExpense: -1 }],
    [{ ...validInput, targetAmount: Number.POSITIVE_INFINITY }],
    [{ ...validInput, horizonMonths: 1.5 }],
  ])("menolak input tidak valid", (input) => {
    expect(validateActionPlanInput(input).ok).toBe(false);
  });
});

describe("grounding dan prompt", () => {
  it("membangun angka hanya dari mesin Planner", () => {
    const grounding = buildActionPlanGrounding(validInput, 10_000_000);
    expect(grounding.monthlySavingRequired).toBe(2_500_000);
    expect(grounding.needsAmount).toBe(8_000_000);
    expect(grounding.wantsAmount).toBe(4_500_000);
    expect(grounding.feasibility).toBe("ok");
  });

  it("memuat fakta dan larangan kalkulasi dalam prompt", () => {
    const grounding = buildActionPlanGrounding(validInput, 10_000_000);
    const prompt = buildActionPlanPrompt(grounding);
    expect(prompt).toContain('"monthlySavingRequired": 2500000');
    expect(prompt).toContain("satu-satunya sumber angka");
    expect(prompt).toContain("Jangan menghitung ulang");
    expect(prompt).toContain("Jangan menyebut ticker");
  });
});

describe("parseActionPlan", () => {
  it("menerima dan merapikan structured output valid", () => {
    const plan = parseActionPlan(JSON.stringify(validPlan));
    expect(plan.actions).toHaveLength(3);
    expect(plan.actions[0].timeframe).toBe("30_days");
  });

  it("menolak JSON malformed", () => {
    expect(() => parseActionPlan("{invalid")).toThrow("bukan JSON");
  });

  it("menolak enum yang tidak dikenal", () => {
    const invalid = structuredClone(validPlan);
    invalid.actions[0].timeframe = "weekly";
    expect(() => parseActionPlan(JSON.stringify(invalid))).toThrow("timeframe");
  });

  it("menolak action plan yang tidak mencakup seluruh horizon", () => {
    const invalid = structuredClone(validPlan);
    invalid.actions[2].timeframe = "90_days";
    expect(() => parseActionPlan(JSON.stringify(invalid))).toThrow("365_days");
  });

  it("menolak jumlah array di luar batas", () => {
    expect(() => parseActionPlan(JSON.stringify({ ...validPlan, actions: [] }))).toThrow(
      "3-6",
    );
    expect(() => parseActionPlan(JSON.stringify({ ...validPlan, risks: [] }))).toThrow(
      "1-3",
    );
  });

  it("menolak string kosong dan terlalu panjang", () => {
    expect(() => parseActionPlan(JSON.stringify({ ...validPlan, summary: "  " }))).toThrow(
      "kosong",
    );
    expect(() =>
      parseActionPlan(JSON.stringify({ ...validPlan, primaryFocus: "x".repeat(601) })),
    ).toThrow("600");
  });
});
