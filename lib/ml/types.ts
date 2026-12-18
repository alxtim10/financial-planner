import type { AllocationSlice } from "@/types/finance";

export type MlEngineSource = "python-ml-service" | "ts-fallback";

export interface FrontierPoint {
  volatility: number;
  expectedReturn: number;
  sharpeRatio: number;
}

export interface MarkowitzOptimizationResult {
  composition: AllocationSlice[];
  expectedReturn: number;
  volatility: number;
  sharpeRatio: number;
  efficientFrontier: FrontierPoint[];
  source: MlEngineSource;
  cached?: boolean;
}

export type ExpenseCategory =
  | "pemasukan"
  | "kebutuhan"
  | "keinginan"
  | "cicilan"
  | "pengeluaran_tahunan"
  | "tabungan";

export interface ParsedExpenseItem {
  raw: string;
  label: string;
  amount: number;
  monthlyEquivalent: number;
  isAnnual: boolean;
  category: ExpenseCategory;
  confidence: number;
}

export interface ParsedExpensesResult {
  items: ParsedExpenseItem[];
  suggestedIncome: number;
  suggestedExpense: number;
  suggestedSavings: number;
  source: MlEngineSource;
}
