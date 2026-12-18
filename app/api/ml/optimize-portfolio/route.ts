import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/session";
import { optimizePortfolioWithMl } from "@/lib/ml/client";
import type { RiskProfile } from "@/types/finance";

export const runtime = "nodejs";

const VALID_PROFILES: readonly RiskProfile[] = ["Konservatif", "Moderat", "Agresif"];

export async function POST(req: Request) {
  const userId = await getCurrentUserId();
  if (!userId) {
    return NextResponse.json({ error: "Silakan login terlebih dahulu." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await req.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  const riskProfile = body.riskProfile;
  const horizonMonths = body.horizonMonths;
  const selectedInstruments = Array.isArray(body.selectedInstruments)
    ? body.selectedInstruments.filter((x): x is string => typeof x === "string")
    : undefined;

  if (
    typeof riskProfile !== "string" ||
    !(VALID_PROFILES as readonly string[]).includes(riskProfile)
  ) {
    return NextResponse.json({ error: "Profil risiko tidak valid." }, { status: 400 });
  }
  if (
    typeof horizonMonths !== "number" ||
    !Number.isInteger(horizonMonths) ||
    horizonMonths <= 0
  ) {
    return NextResponse.json(
      { error: "Jangka waktu harus bilangan bulat lebih besar dari 0." },
      { status: 400 },
    );
  }

  const result = await optimizePortfolioWithMl({
    riskProfile: riskProfile as RiskProfile,
    horizonMonths,
    selectedInstruments,
  });

  return NextResponse.json(result, { status: 200 });
}
