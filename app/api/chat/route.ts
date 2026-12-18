import { GoogleGenAI, type Content, type FunctionCall, type Part } from "@google/genai";
import { NextResponse } from "next/server";
import { FINANCIAL_PLANNER_PROMPT } from "@/lib/prompt";
import { getFinancialTwinContext } from "@/lib/ai/financialContext";
import { CHAT_TOOL_DECLARATIONS, executeFinancialTool } from "@/lib/ai/tools";
import { recordAiTrace } from "@/lib/ai/telemetry";
import { getCurrentUserId } from "@/lib/auth/session";
import { getUsageStatus, incrementUsage } from "@/lib/chat/usage";
import { prisma } from "@/lib/db";
import { normalizePlan } from "@/lib/billing/plan";
import type { ChatRequest } from "@/types/chat";

export const runtime = "nodejs";

const MAX_HISTORY = 20;
const MAX_TOOL_ROUNDS = 2;
const MODEL = process.env.GEMINI_MODEL || "gemini-flash-lite-latest";

const TOOL_USAGE_INSTRUCTION = `
## Alat Simulasi Deterministik (Wajib Dipakai untuk Angka)
Jika pengguna menanyakan simulasi, perubahan target, jangka waktu, setoran bulanan, atau skenario "bagaimana jika":
- JANGAN menghitung angka secara manual di teks.
- Panggil fungsi tool yang tersedia (\`simulate_investment_goal\`, \`simulate_budget_plan\`, \`evaluate_emergency_fund\`, \`run_monte_carlo_simulation\`).
- Gunakan angka hasil tool sebagai satu-satunya sumber kebenaran dalam penjelasan Anda.`;

const apiKey = process.env.GEMINI_API_KEY;
const ai = apiKey ? new GoogleGenAI({ apiKey }) : null;

/** Ekstrak status & pesan dari error SDK Gemini untuk logging diagnostik. */
function describeError(err: unknown): string {
  if (err && typeof err === "object") {
    const e = err as Record<string, unknown>;
    const status = e.status ?? e.code ?? "";
    const message = e.message ?? String(err);
    return `[${status}] ${message}`;
  }
  return String(err);
}

export async function POST(req: Request) {
  // Guard: API key belum diset.
  if (!ai) {
    console.error("GEMINI_API_KEY belum diset di environment.");
    return NextResponse.json(
      { error: "Konfigurasi server belum lengkap. Hubungi admin." },
      { status: 500 },
    );
  }

  // Guard: wajib login (chat dipersonalisasi + dihitung kuota per pengguna).
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  // Guard: kuota harian chat AI sesuai plan (free/pro). Lewat batas → 429.
  const user = await prisma.user.findUnique({ where: { id: userId } });
  const plan = normalizePlan(user?.plan);
  const usage = await getUsageStatus(userId, plan);
  if (!usage.allowed) {
    const upsell = plan === "pro" ? "" : " Upgrade ke Pro untuk kuota lebih besar.";
    return NextResponse.json(
      {
        error: `Kuota chat harian (${usage.limit} pesan) sudah habis. Coba lagi besok.${upsell}`,
      },
      { status: 429 },
    );
  }

  // Validasi body.
  let body: ChatRequest;
  try {
    body = (await req.json()) as ChatRequest;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const { message, history = [] } = body;
  if (typeof message !== "string" || !message.trim()) {
    return NextResponse.json({ error: "Pesan tidak boleh kosong." }, { status: 400 });
  }

  // Potong history ke 20 pesan terakhir dan petakan ke format native Gemini.
  const trimmed = Array.isArray(history) ? history.slice(-MAX_HISTORY) : [];
  const conversationContents: Content[] = [
    ...trimmed.map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    })),
    { role: "user", parts: [{ text: message }] },
  ];

  const startedAt = Date.now();
  console.log(`[chat] -> ${MODEL} | history=${trimmed.length} | msg="${message.slice(0, 60)}"`);

  const dynamicContext = await getFinancialTwinContext();
  const effectiveSystemPrompt = `${FINANCIAL_PLANNER_PROMPT}${TOOL_USAGE_INSTRUCTION}${dynamicContext}`;

  let initialStream: Awaited<ReturnType<typeof ai.models.generateContentStream>>;
  try {
    initialStream = await ai.models.generateContentStream({
      model: MODEL,
      contents: conversationContents,
      config: {
        systemInstruction: effectiveSystemPrompt,
        temperature: 0.4,
        tools: [{ functionDeclarations: CHAT_TOOL_DECLARATIONS }],
      },
    });
  } catch (err) {
    console.error(`[chat] init error setelah ${Date.now() - startedAt}ms:`, describeError(err));
    await recordAiTrace(userId, {
      endpoint: "/api/chat",
      model: MODEL,
      latencyMs: Date.now() - startedAt,
      inputTokens: 0,
      outputTokens: 0,
      toolCallsCount: 0,
      validationPassed: false,
      repaired: false,
      errorCode: "INIT_ERROR",
    });
    return NextResponse.json(
      { error: "Maaf, gagal memulai sesi. Coba lagi sebentar." },
      { status: 500 },
    );
  }

  // Sesi berhasil dimulai → hitung 1 pemakaian kuota harian.
  incrementUsage(userId).catch((err) =>
    console.error("[chat] gagal menaikkan kuota pemakaian:", err),
  );

  const encoder = new TextEncoder();
  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      let firstToken = true;
      let totalInputTokens = 0;
      let totalOutputTokens = 0;
      let toolCallsCount = 0;
      const toolNames: string[] = [];
      let streamErrorCode: string | undefined;

      try {
        let activeStream = initialStream;

        for (let round = 0; round <= MAX_TOOL_ROUNDS; round++) {
          const roundCalls: FunctionCall[] = [];
          let roundPromptTokens = 0;
          let roundOutputTokens = 0;

          for await (const chunk of activeStream) {
            if (chunk.usageMetadata) {
              if (typeof chunk.usageMetadata.promptTokenCount === "number") {
                roundPromptTokens = chunk.usageMetadata.promptTokenCount;
              }
              if (typeof chunk.usageMetadata.candidatesTokenCount === "number") {
                roundOutputTokens = chunk.usageMetadata.candidatesTokenCount;
              }
            }

            if (chunk.functionCalls && chunk.functionCalls.length > 0) {
              roundCalls.push(...chunk.functionCalls);
            }

            const text = chunk.text;
            if (text) {
              if (firstToken) {
                console.log(`[chat] token pertama setelah ${Date.now() - startedAt}ms`);
                firstToken = false;
              }
              controller.enqueue(encoder.encode(text));
            }
          }

          totalInputTokens += roundPromptTokens;
          totalOutputTokens += roundOutputTokens;

          if (roundCalls.length === 0 || round === MAX_TOOL_ROUNDS) {
            break;
          }

          const modelParts: Part[] = roundCalls.map((fc) => ({ functionCall: fc }));
          const responseParts: Part[] = [];
          const executedLabels: string[] = [];

          for (const fc of roundCalls) {
            const toolName = fc.name ?? "unknown_tool";
            const result = executeFinancialTool(toolName, fc.args);
            toolCallsCount += 1;
            if (result.ok) {
              toolNames.push(toolName);
              executedLabels.push(`\`${toolName}\``);
            }
            responseParts.push({
              functionResponse: {
                id: fc.id,
                name: toolName,
                response: result.ok ? { output: result.data } : { error: result.error },
              },
            });
          }

          if (executedLabels.length > 0) {
            controller.enqueue(
              encoder.encode(
                `> *Terverifikasi mesin hitung: ${executedLabels.join(", ")}*\n\n`,
              ),
            );
          }

          conversationContents.push(
            { role: "model", parts: modelParts },
            { role: "user", parts: responseParts },
          );

          activeStream = await ai.models.generateContentStream({
            model: MODEL,
            contents: conversationContents,
            config: {
              systemInstruction: effectiveSystemPrompt,
              temperature: 0.4,
              tools: [{ functionDeclarations: CHAT_TOOL_DECLARATIONS }],
            },
          });
        }

        console.log(`[chat] selesai dalam ${Date.now() - startedAt}ms`);
      } catch (err) {
        streamErrorCode = "STREAM_ERROR";
        console.error(`[chat] stream error setelah ${Date.now() - startedAt}ms:`, describeError(err));
        controller.enqueue(encoder.encode("\n\n[[STREAM_ERROR]]"));
      } finally {
        void recordAiTrace(userId, {
          endpoint: "/api/chat",
          model: MODEL,
          latencyMs: Date.now() - startedAt,
          inputTokens: totalInputTokens,
          outputTokens: totalOutputTokens,
          toolCallsCount,
          toolNames,
          validationPassed: !streamErrorCode,
          repaired: false,
          errorCode: streamErrorCode,
        });
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}
