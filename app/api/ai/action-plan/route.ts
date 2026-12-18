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
  parseActionPlan,
  validateActionPlanInput,
} from "@/lib/ai/actionPlan";
import type { AiActionPlanResponse } from "@/types/aiActionPlan";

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
 * Gemini hanya menyusun narasi terstruktur dari fakta tersebut.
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

  let grounding;
  try {
    grounding = buildActionPlanGrounding(validation.value, profile.currentSavings);
  } catch (err) {
    console.error("[ai-action-plan] input mesin Planner tidak valid:", describeError(err));
    return NextResponse.json(
      { error: "Data skenario tidak dapat dihitung. Periksa kembali input Planner." },
      { status: 400 },
    );
  }

  let rawResponse: string;
  try {
    const response = await ai.models.generateContent({
      model: MODEL,
      contents: buildActionPlanPrompt(grounding),
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.2,
        responseMimeType: "application/json",
        responseJsonSchema: ACTION_PLAN_JSON_SCHEMA,
      },
    });
    rawResponse = response.text ?? "";
  } catch (err) {
    console.error("[ai-action-plan] provider gagal:", describeError(err));
    return NextResponse.json(
      { error: "Maaf, AI Action Plan belum dapat dibuat. Coba lagi sebentar." },
      { status: 502 },
    );
  }

  let actionPlan;
  try {
    actionPlan = parseActionPlan(rawResponse);
  } catch (err) {
    console.error("[ai-action-plan] structured output tidak valid:", describeError(err));
    return NextResponse.json(
      { error: "Respons AI tidak lolos validasi. Silakan coba lagi." },
      { status: 502 },
    );
  }

  try {
    await incrementUsage(userId);
  } catch (err) {
    // Konsisten dengan chat: kegagalan pencatatan kuota tidak membuang hasil
    // yang sudah berhasil dibuat, tetapi tetap terlihat pada log operasional.
    console.error("[ai-action-plan] gagal menaikkan kuota:", describeError(err));
  }

  await trackEvent(userId, "ai_action_plan_generated", {
    feasibility: grounding.feasibility,
    actionCount: actionPlan.actions.length,
  });

  const payload: AiActionPlanResponse = {
    plan: actionPlan,
    grounding,
  };
  return NextResponse.json(payload, { status: 200 });
}
