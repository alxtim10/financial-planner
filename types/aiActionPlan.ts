import type { FeasibilitySeverity } from "./planner";

export interface AiActionPlanInput {
  monthlyIncome: number;
  monthlyExpense: number;
  targetAmount: number;
  horizonMonths: number;
}

export interface ActionPlanGrounding {
  monthlyIncome: number;
  monthlyExpense: number;
  currentSavings: number;
  targetAmount: number;
  horizonMonths: number;
  monthlySavingRequired: number;
  needsAmount: number;
  wantsAmount: number;
  feasibility: FeasibilitySeverity;
  feasibilityReason: string;
  alreadyReached: boolean;
}

export type ActionTimeframe = "30_days" | "90_days" | "365_days";
export type ActionPriority = "high" | "medium" | "low";

export interface ActionPlanItem {
  timeframe: ActionTimeframe;
  priority: ActionPriority;
  action: string;
  reason: string;
}

export interface AiActionPlan {
  summary: string;
  primaryFocus: string;
  actions: ActionPlanItem[];
  risks: string[];
  assumptions: string[];
}

export interface AiActionPlanResponse {
  plan: AiActionPlan;
  grounding: ActionPlanGrounding;
}
