import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { hashPassword, verifyPassword } from "@/lib/auth/password";
import { loginRateLimiter } from "@/lib/auth/rateLimit";
import { setSessionCookie } from "@/lib/auth/session";

export const runtime = "nodejs";

const DEMO_USERNAME = process.env.SEED_USERNAME?.trim() || "demo";
const DEMO_PASSWORD = process.env.SEED_PASSWORD?.trim() || "demo1234";

/** Jalankan `fn` dengan retry singkat untuk menahan koneksi DB yang cold/transient. */
async function withRetry<T>(fn: () => Promise<T>, attempts = 3, delayMs = 200): Promise<T> {
  let lastErr: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      if (i < attempts - 1) await new Promise((r) => setTimeout(r, delayMs * (i + 1)));
    }
  }
  throw lastErr;
}

function clientIp(req: Request): string {
  const forwarded = req.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return "local";
}

/**
 * POST /api/auth/login
 *
 * Mendukung dua mode eksplisit:
 * 1. `{ mode: "demo" }`: masuk ke akun demo terpisah (auto-provision sekali bila
 *    belum ada di DB fresh).
 * 2. `{ username, password }`: verifikasi kredensial penuh menggunakan scrypt
 *    (`verifyPassword`) dan proteksi brute-force via `loginRateLimiter`.
 */
export async function POST(req: Request) {
  let body: Record<string, unknown> = {};
  try {
    const parsed: unknown = await req.json();
    if (typeof parsed === "object" && parsed !== null) {
      body = parsed as Record<string, unknown>;
    }
  } catch {
    return NextResponse.json({ error: "Permintaan tidak valid." }, { status: 400 });
  }

  try {
    if (body.mode === "demo") {
      let demoUser = await withRetry(() =>
        prisma.user.findUnique({ where: { username: DEMO_USERNAME } }),
      );

      if (!demoUser) {
        const passwordHash = await hashPassword(DEMO_PASSWORD);
        demoUser = await withRetry(() =>
          prisma.user.create({
            data: { username: DEMO_USERNAME, passwordHash },
          }),
        );
      }

      await setSessionCookie(demoUser.id);
      return NextResponse.json({ username: demoUser.username }, { status: 200 });
    }

    const username = typeof body.username === "string" ? body.username.trim() : "";
    const password = typeof body.password === "string" ? body.password : "";

    if (!username || !password) {
      return NextResponse.json(
        { error: "Username dan password wajib diisi." },
        { status: 400 },
      );
    }

    const rateKey = `${clientIp(req)}:${username.toLowerCase()}`;
    const rate = loginRateLimiter.check(rateKey);
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan gagal. Coba lagi dalam ${rate.retryAfterSec} detik.`,
        },
        { status: 429 },
      );
    }

    const user = await withRetry(() =>
      prisma.user.findUnique({ where: { username } }),
    );

    const passwordValid = user ? await verifyPassword(password, user.passwordHash) : false;
    if (!user || !passwordValid) {
      loginRateLimiter.recordFailure(rateKey);
      return NextResponse.json(
        { error: "Username atau password salah." },
        { status: 401 },
      );
    }

    loginRateLimiter.reset(rateKey);
    await setSessionCookie(user.id);
    return NextResponse.json({ username: user.username }, { status: 200 });
  } catch (err) {
    console.error("[auth/login] gagal memproses login:", err);
    return NextResponse.json(
      { error: "Maaf, server sedang sibuk. Coba tekan Masuk sekali lagi." },
      { status: 503 },
    );
  }
}
