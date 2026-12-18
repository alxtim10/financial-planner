import { trackEvent } from "@/lib/analytics/track";

/**
 * Metadata telemetri untuk setiap panggilan AI (/api/chat maupun /api/ai/action-plan).
 * Disimpan ke tabel AnalyticsEvent dengan nama event "ai_trace" agar tidak
 * memerlukan migrasi skema database tambahan.
 */
export interface AiTraceMetadata {
  endpoint: "/api/chat" | "/api/ai/action-plan";
  model: string;
  latencyMs: number;
  inputTokens: number;
  outputTokens: number;
  toolCallsCount: number;
  toolNames?: string[];
  validationPassed: boolean;
  repaired: boolean;
  errorCode?: string;
}

export interface AiTraceRow {
  event: string;
  metadata?: unknown;
}

export interface AiTelemetrySummary {
  totalCalls: number;
  chatCalls: number;
  actionPlanCalls: number;
  latencyP50Ms: number;
  latencyP95Ms: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  avgTokensPerCall: number;
  validationPassRate: number;
  repairRate: number;
  toolUsageRate: number;
  estimatedCostUsd: number;
}

// Referensi tarif Gemini Flash Lite (per 1M token): $0.075 input, $0.30 output.
const INPUT_COST_PER_MILLION_USD = 0.075;
const OUTPUT_COST_PER_MILLION_USD = 0.3;

/** Catat telemetri panggilan AI secara fire-and-forget (tidak pernah melempar error). */
export async function recordAiTrace(
  userId: string,
  trace: AiTraceMetadata,
): Promise<void> {
  const safeTrace: AiTraceMetadata = {
    ...trace,
    latencyMs: Math.max(0, Math.round(trace.latencyMs)),
    inputTokens: Math.max(0, Math.round(trace.inputTokens)),
    outputTokens: Math.max(0, Math.round(trace.outputTokens)),
    toolCallsCount: Math.max(0, Math.round(trace.toolCallsCount)),
  };
  await trackEvent(
    userId,
    "ai_trace",
    safeTrace as unknown as Record<string, unknown>,
  );
}

/** Hitung nilai persentil (nearest-rank) pada array angka yang sudah terurut naik. */
function percentile(sorted: number[], p: number): number {
  if (sorted.length === 0) return 0;
  const idx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.ceil((p / 100) * sorted.length) - 1),
  );
  return sorted[idx];
}

function toNonNegativeNumber(value: unknown): number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : 0;
}

/**
 * Pure function untuk mengagregasi metrik observabilitas AI dari baris AnalyticsEvent.
 * Baris selain "ai_trace" atau metadata yang cacat diabaikan dengan aman.
 */
export function computeAiTelemetry(rows: readonly AiTraceRow[]): AiTelemetrySummary {
  const latencies: number[] = [];
  let totalCalls = 0;
  let chatCalls = 0;
  let actionPlanCalls = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let passedCount = 0;
  let repairedCount = 0;
  let toolUsedCount = 0;

  for (const row of rows) {
    if (!row || row.event !== "ai_trace") continue;
    if (typeof row.metadata !== "object" || row.metadata === null) continue;

    const meta = row.metadata as Record<string, unknown>;
    const endpoint = meta.endpoint;
    if (endpoint !== "/api/chat" && endpoint !== "/api/ai/action-plan") continue;

    totalCalls += 1;
    if (endpoint === "/api/chat") chatCalls += 1;
    else actionPlanCalls += 1;

    latencies.push(toNonNegativeNumber(meta.latencyMs));
    totalInputTokens += toNonNegativeNumber(meta.inputTokens);
    totalOutputTokens += toNonNegativeNumber(meta.outputTokens);

    if (meta.validationPassed === true) passedCount += 1;
    if (meta.repaired === true) repairedCount += 1;
    if (toNonNegativeNumber(meta.toolCallsCount) > 0) toolUsedCount += 1;
  }

  latencies.sort((a, b) => a - b);

  const estimatedCostUsd =
    (totalInputTokens / 1_000_000) * INPUT_COST_PER_MILLION_USD +
    (totalOutputTokens / 1_000_000) * OUTPUT_COST_PER_MILLION_USD;

  return {
    totalCalls,
    chatCalls,
    actionPlanCalls,
    latencyP50Ms: percentile(latencies, 50),
    latencyP95Ms: percentile(latencies, 95),
    totalInputTokens,
    totalOutputTokens,
    avgTokensPerCall:
      totalCalls > 0 ? Math.round((totalInputTokens + totalOutputTokens) / totalCalls) : 0,
    validationPassRate: totalCalls > 0 ? passedCount / totalCalls : 1,
    repairRate: totalCalls > 0 ? repairedCount / totalCalls : 0,
    toolUsageRate: chatCalls > 0 ? toolUsedCount / chatCalls : 0,
    estimatedCostUsd,
  };
}
