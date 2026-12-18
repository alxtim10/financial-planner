import { describe, expect, it } from "vitest";
import { computeAiTelemetry } from "./telemetry";

describe("computeAiTelemetry", () => {
  it("mengembalikan nilai nol yang aman saat belum ada trace", () => {
    const summary = computeAiTelemetry([]);
    expect(summary).toEqual({
      totalCalls: 0,
      chatCalls: 0,
      actionPlanCalls: 0,
      latencyP50Ms: 0,
      latencyP95Ms: 0,
      totalInputTokens: 0,
      totalOutputTokens: 0,
      avgTokensPerCall: 0,
      validationPassRate: 1,
      repairRate: 0,
      toolUsageRate: 0,
      estimatedCostUsd: 0,
    });
  });

  it("menghitung persentil latensi, pass rate, repair rate, tool usage, dan token dengan benar", () => {
    const summary = computeAiTelemetry([
      { event: "profile_completed", metadata: {} },
      { event: "ai_trace", metadata: null },
      {
        event: "ai_trace",
        metadata: {
          endpoint: "/api/chat",
          model: "gemini-flash-lite-latest",
          latencyMs: 400,
          inputTokens: 1000,
          outputTokens: 200,
          toolCallsCount: 1,
          validationPassed: true,
          repaired: false,
        },
      },
      {
        event: "ai_trace",
        metadata: {
          endpoint: "/api/chat",
          model: "gemini-flash-lite-latest",
          latencyMs: 800,
          inputTokens: 1500,
          outputTokens: 300,
          toolCallsCount: 0,
          validationPassed: true,
          repaired: false,
        },
      },
      {
        event: "ai_trace",
        metadata: {
          endpoint: "/api/ai/action-plan",
          model: "gemini-flash-lite-latest",
          latencyMs: 1200,
          inputTokens: 2000,
          outputTokens: 500,
          toolCallsCount: 0,
          validationPassed: true,
          repaired: true,
        },
      },
      {
        event: "ai_trace",
        metadata: {
          endpoint: "/api/ai/action-plan",
          model: "gemini-flash-lite-latest",
          latencyMs: 2000,
          inputTokens: 1500,
          outputTokens: 0,
          toolCallsCount: 0,
          validationPassed: false,
          repaired: true,
        },
      },
    ]);

    expect(summary.totalCalls).toBe(4);
    expect(summary.chatCalls).toBe(2);
    expect(summary.actionPlanCalls).toBe(2);
    expect(summary.latencyP50Ms).toBe(800);
    expect(summary.latencyP95Ms).toBe(2000);
    expect(summary.totalInputTokens).toBe(6000);
    expect(summary.totalOutputTokens).toBe(1000);
    expect(summary.avgTokensPerCall).toBe(1750);
    expect(summary.validationPassRate).toBe(0.75);
    expect(summary.repairRate).toBe(0.5);
    expect(summary.toolUsageRate).toBe(0.5);
    expect(summary.estimatedCostUsd).toBeGreaterThan(0);
  });
});
