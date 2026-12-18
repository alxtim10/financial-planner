import { GoogleGenAI } from "@google/genai";
import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/session";
import { normalizePlan } from "@/lib/billing/plan";
import { getUsageStatus, incrementUsage } from "@/lib/chat/usage";
import { prisma } from "@/lib/db";
import { getLatestProfile } from "@/lib/profileGate";
import { trackEvent } from "@/lib/analytics/track";
import {
  ACTION_PLAN_JSON_SCHEMA,
  buildActionPlanGrounding,
  buildActionPlanPrompt,
  buildActionPlanRepairPrompt,
  parseActionPlan,
  validateActionPlanInput,
  verifyActionPlanGuardrails,
} from "@/lib/ai/actionPlan";
import { recordAiTrace } from "@/lib/ai/telemetry";
import type { ActionPlanGrounding, AiActionPlan, AiActionPlanResponse } from "@/types/aiActionPlan";

export const runtime = "nodejs";

const MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";
const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

const SYSTEM_INSTRUCTION = `Kamu adalah penyusun action plan keuangan edukatif Tabungin.
Kamu tidak melakukan perhitungan finansial. Semua angka dan status hanya berasal dari fakta deterministik yang diberikan aplikasi.
Kamu tidak merekomendasikan produk, merek, ticker, sekuritas, atau menjanjikan keuntungan.
Kamu menjawab dalam Bahasa Indonesia yang ringkas, konkret, netral, dan tidak menghakimi.`;

function describeError(err: unknown): string {
  if (err && typeof err === "object") {
    const value = err as Record<string, unknown>;
    return `[${String(value.status ?? value.code ?? "")}] ${String(value.message ?? err)}`;
  }
  return String(err);
}

/**
 * POST /api/ai/action-plan
 *
 * Angka dihitung ulang oleh computeGoalBudget melalui buildActionPlanGrounding.
 * Gemini hanya menyusun narasi terstruktur dari fakta tersebut, diikuti
 * verifier programatis dan maksimal 1x self-correction loop bila melanggar.
 */
export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  if (!ai) {
    console.error("[ai-action-plan] GEMINI_API_KEY belum diset.");
    return NextResponse.json(
      { error: "Konfigurasi AI server belum lengkap. Hubungi admin." },
      { status: 500 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const validation = validateActionPlanInput(body);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  let profile: Awaited<ReturnType<typeof getLatestProfile>>;
  let usage: Awaited<ReturnType<typeof getUsageStatus>>;
  try {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    const plan = normalizePlan(user?.plan);
    [profile, usage] = await Promise.all([
      getLatestProfile(userId),
      getUsageStatus(userId, plan),
    ]);
  } catch (err) {
    console.error("[ai-action-plan] gagal membaca konteks pengguna:", describeError(err));
    return NextResponse.json(
      { error: "Maaf, gagal memuat data keuangan Anda. Coba lagi sebentar." },
      { status: 500 },
    );
  }

  if (!profile) {
    return NextResponse.json(
      { error: "Lengkapi profil finansial sebelum membuat AI Action Plan." },
      { status: 400 },
    );
  }

  if (!usage.allowed) {
    return NextResponse.json(
      {
        error: `Kuota AI harian (${usage.limit} permintaan) sudah habis. Coba lagi besok.`,
      },
      { status: 429 },
    );
  }

  let grounding: ActionPlanGrounding;
  try {
    grounding = buildActionPlanGrounding(validation.value, profile.currentSavings);
  } catch (err) {
    console.error("[ai-action-plan] input mesin Planner tidak valid:", describeError(err));
    return NextResponse.json(
      { error: "Data skenario tidak dapat dihitung. Periksa kembali input Planner." },
      { status: 400 },
    );
  }

  const startedAt = Date.now();
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let repaired = false;

  async function callModel(prompt: string): Promise<string> {
    if (!ai) throw new Error("GEMINI_API_KEY belum diset.");
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: ACTION_PLAN_JSON_SCHEMA,
      },
    });
    totalInputTokens += response.usageMetadata?.promptTokenCount ?? 0;
    totalOutputTokens += response.usageMetadata?.candidatesTokenCount ?? 0;
    return response.text ?? "";
  }

  function validateAndVerify(raw: string): {
    plan?: AiActionPlan;
    violations: string[];
  } {
    try {
      const parsed = parseActionPlan(raw);
      const guardrail = verifyActionPlanGuardrails(parsed, grounding);
      if (!guardrail.passed) {
        return {
          violations: guardrail.violations.map((v) => `[${v.code}] ${v.field}: ${v.detail}`),
        };
      }
      return { plan: parsed, violations: [] };
    } catch (err) {
      return {
        violations: [err instanceof Error ? err.message : "Format JSON tidak valid."],
      };
    }
  }

  let rawResponse: string;
  try {
    rawResponse = await callModel(buildActionPlanPrompt(grounding));
  } catch (err) {
    console.error("[ai-action-plan] provider gagal:", describeError(err));
    await recordAiTrace(userId, {
      endpoint: "/api/ai/action-plan",
      model: MODEL,
      latencyMs: Date.now() - startedAt,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      toolCallsCount: 0,
      validationPassed: false,
      repaired: false,
      errorCode: "PROVIDER_ERROR",
    });
    return NextResponse.json(
      { error: "Maaf, AI Action Plan belum dapat dibuat. Coba lagi sebentar." },
      { status: 502 },
    );
  }

  let check = validateAndVerify(rawResponse);

  // 1x self-correction loop (critic -> repair) bila parse atau guardrail gagal.
  if (!check.plan) {
    repaired = true;
    console.warn("[ai-action-plan] memicu 1x repair pass:", check.violations.join(" | "));
    try {
      const repairRaw = await callModel(
        buildActionPlanRepairPrompt(grounding, rawResponse, check.violations),
      );
      check = validateAndVerify(repairRaw);
    } catch (err) {
      console.error("[ai-action-plan] repair pass gagal:", describeError(err));
    }
  }

  if (!check.plan) {
    console.error("[ai-action-plan] gagal validasi setelah repair:", check.violations.join(" | "));
    await recordAiTrace(userId, {
      endpoint: "/api/ai/action-plan",
      model: MODEL,
      latencyMs: Date.now() - startedAt,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      toolCallsCount: 0,
      validationPassed: false,
      repaired,
      errorCode: "GUARDRAIL_VALIDATION_FAILED",
    });
    return NextResponse.json(
      { error: "Respons AI tidak lolos validasi. Silakan coba lagi." },
      { status: 502 },
    );
  }

  const actionPlan = check.plan;

  try {
    await incrementUsage(userId);
  } catch (err) {
    console.error("[ai-action-plan] gagal menaikkan kuota:", describeError(err));
  }

  await Promise.all([
    trackEvent(userId, "ai_action_plan_generated", {
      feasibility: grounding.feasibility,
      actionCount: actionPlan.actions.length,
      repaired,
    }),
    recordAiTrace(userId, {
      endpoint: "/api/ai/action-plan",
      model: MODEL,
      latencyMs: Date.now() - startedAt,
      inputTokens: totalInputTokens,
      outputTokens: totalOutputTokens,
      toolCallsCount: 0,
      validationPassed: true,
      repaired,
    }),
  ]);

  const payload: AiActionPlanResponse = {
    plan: actionPlan,
    grounding,
  };
  return NextResponse.json(payload, { status: 200 });
}
