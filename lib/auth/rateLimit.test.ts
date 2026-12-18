import { describe, expect, it } from "vitest";
import { LoginRateLimiter } from "./rateLimit";

describe("LoginRateLimiter", () => {
  it("memblokir setelah melebihi batas percobaan dalam window dan pulih setelah window berlalu", () => {
    const limiter = new LoginRateLimiter(3, 60_000);
    const key = "127.0.0.1:demo";
    const t0 = 1_000_000;

    expect(limiter.check(key, t0).allowed).toBe(true);
    limiter.recordFailure(key, t0);
    limiter.recordFailure(key, t0 + 1_000);
    limiter.recordFailure(key, t0 + 2_000);

    const blocked = limiter.check(key, t0 + 3_000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // Setelah melewati 60 detik dari kegagalan pertama, slot kembali terbuka.
    expect(limiter.check(key, t0 + 61_000).allowed).toBe(true);
  });

  it("mengosongkan counter saat reset dipanggil", () => {
    const limiter = new LoginRateLimiter(2, 60_000);
    const key = "127.0.0.1:user";
    limiter.recordFailure(key, 1000);
    limiter.recordFailure(key, 2000);
    expect(limiter.check(key, 3000).allowed).toBe(false);

    limiter.reset(key);
    expect(limiter.check(key, 3000).allowed).toBe(true);
  });
});
