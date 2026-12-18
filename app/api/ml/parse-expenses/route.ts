import { NextResponse } from "next/server";
import { getCurrentUserId } from "@/lib/auth/session";
import { parseExpensesWithMl } from "@/lib/ml/client";

export const runtime = "nodejs";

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

  const text = typeof body.text === "string" ? body.text.trim() : "";
  if (text.length < 2 || text.length > 2000) {
    return NextResponse.json(
      { error: "Catatan keuangan harus berisi 2–2000 karakter." },
      { status: 400 },
    );
  }

  const result = await parseExpensesWithMl(text);
  return NextResponse.json(result, { status: 200 });
}
