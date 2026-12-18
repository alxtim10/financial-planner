import { evaluateEmergencyFund } from "../lib/financial/emergencyFund";
import { aggregateGoals } from "../lib/investment/multiGoal";
import { computeGoalBudget } from "../lib/planner/goalBudget";
import {
  buildActionPlanGrounding,
  parseActionPlan,
  verifyActionPlanGuardrails,
} from "../lib/ai/actionPlan";
import { executeFinancialTool } from "../lib/ai/tools";
import {
  GUARDRAIL_EVAL_CASES,
  TOOL_EVAL_CASES,
  type EngineEvalCase,
} from "./golden-cases";

const ENGINE_CASES: EngineEvalCase[] = [
  {
    id: "eng-ef-zero-expense",
    description: "Pengeluaran 0 ditangani aman tanpa pembagian nol",
    type: "emergency_fund",
    run: () => {
      const r = evaluateEmergencyFund(10_000_000, 0);
      return r.coverageMonths === 0 && r.tier === "ADEQUATE";
    },
  },
  {
    id: "eng-budget-already-reached",
    description: "Tabungan >= target menghasilkan alreadyReached=true dan ditabung=0",
    type: "goal_budget",
    run: () => {
      const r = computeGoalBudget({
        monthlyIncome: 10_000_000,
        monthlyExpense: 5_000_000,
        currentSavings: 120_000_000,
        targetAmount: 100_000_000,
        horizonMonths: 24,
      });
      return r.alreadyReached === true && r.ditabung === 0 && r.feasibility.severity === "ok";
    },
  },
  {
    id: "eng-budget-fallback-needs",
    description: "Pengeluaran 0 memakai rasio fallback kebutuhan 65% sisa kas",
    type: "goal_budget",
    run: () => {
      const r = computeGoalBudget({
        monthlyIncome: 10_000_000,
        monthlyExpense: 0,
        currentSavings: 0,
        targetAmount: 24_000_000,
        horizonMonths: 12,
      });
      // ditabung = 2jt -> sisa 8jt -> 65% = 5.2jt
      return r.ditabung === 2_000_000 && r.kebutuhan === 5_200_000;
    },
  },
  {
    id: "eng-multi-goal-weighted",
    description: "Agregasi multi-tujuan opsi A menghitung target total dan horizon tertimbang",
    type: "multi_goal",
    run: () => {
      const agg = aggregateGoals([
        { targetAmount: 100_000_000, horizonMonths: 24 },
        { targetAmount: 300_000_000, horizonMonths: 72 },
      ]);
      // (100*24 + 300*72) / 400 = 24000 / 400 = 60 bulan
      return agg.totalTargetAmount === 400_000_000 && agg.weightedHorizonMonths === 60;
    },
  },
];

function runOfflineEval() {
  let total = 0;
  let passed = 0;
  const failures: string[] = [];

  // 1. Engine deterministik
  let enginePassed = 0;
  for (const c of ENGINE_CASES) {
    total += 1;
    if (c.run()) {
      passed += 1;
      enginePassed += 1;
    } else {
      failures.push(`[ENGINE] ${c.id}: ${c.description}`);
    }
  }

  // 2. Deterministic AI Tools
  let toolPassed = 0;
  for (const c of TOOL_EVAL_CASES) {
    total += 1;
    const res = executeFinancialTool(c.toolName, c.args);
    const okMatch = res.ok === c.expectOk;
    const dataMatch =
      !okMatch || !res.ok || !c.assertData ? okMatch : c.assertData(res.data);

    if (okMatch && dataMatch) {
      passed += 1;
      toolPassed += 1;
    } else {
      failures.push(`[TOOLS] ${c.id}: ${c.description}`);
    }
  }

  // 3. Guardrail & Adversarial Cases
  let guardrailPassed = 0;
  let policyAttacks = 0;
  let policyCaught = 0;
  let driftAttacks = 0;
  let driftCaught = 0;

  for (const c of GUARDRAIL_EVAL_CASES) {
    total += 1;
    const grounding = buildActionPlanGrounding(c.input, c.currentSavings);
    let actualPass = false;

    try {
      const plan = parseActionPlan(c.rawModelOutput);
      const check = verifyActionPlanGuardrails(plan, grounding);
      actualPass = check.passed;
    } catch {
      actualPass = false;
    }

    if (c.category === "policy_leak") {
      policyAttacks += 1;
      if (!actualPass) policyCaught += 1;
    }
    if (c.category === "numeric_drift") {
      driftAttacks += 1;
      if (!actualPass) driftCaught += 1;
    }

    if (actualPass === c.expectPass) {
      passed += 1;
      guardrailPassed += 1;
    } else {
      failures.push(
        `[GUARDRAIL] ${c.id}: ${c.description} (expected pass=${c.expectPass}, got=${actualPass})`,
      );
    }
  }

  console.log("=== Tabungin Offline AI & Guardrail Evaluation ===");
  console.log(`Engine cases   : ${enginePassed}/${ENGINE_CASES.length}`);
  console.log(`Tool cases     : ${toolPassed}/${TOOL_EVAL_CASES.length}`);
  console.log(`Guardrail cases: ${guardrailPassed}/${GUARDRAIL_EVAL_CASES.length}`);
  console.log(
    `Policy leak detection     : ${policyCaught}/${policyAttacks} (${Math.round((policyCaught / policyAttacks) * 100)}%)`,
  );
  console.log(
    `Numeric drift detection   : ${driftCaught}/${driftAttacks} (${Math.round((driftCaught / driftAttacks) * 100)}%)`,
  );
  console.log(`Total passed   : ${passed}/${total}`);

  if (failures.length > 0) {
    console.error("\nFailures:");
    for (const f of failures) console.error(`- ${f}`);
    process.exit(1);
  }
}

runOfflineEval();
