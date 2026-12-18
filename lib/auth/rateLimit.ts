/**
 * Sliding-window rate limiter sederhana di memori proses untuk membatasi
 * percobaan login gagal berulang (proteksi brute-force).
 */
export class LoginRateLimiter {
  private readonly maxAttempts: number;
  private readonly windowMs: number;
  private readonly attempts = new Map<string, number[]>();

  constructor(maxAttempts = 10, windowMs = 5 * 60 * 1000) {
    this.maxAttempts = maxAttempts;
    this.windowMs = windowMs;
  }

  private prune(key: string, now: number): number[] {
    const timestamps = this.attempts.get(key) ?? [];
    const cutoff = now - this.windowMs;
    const valid = timestamps.filter((t) => t > cutoff);
    if (valid.length === 0) {
      this.attempts.delete(key);
    } else {
      this.attempts.set(key, valid);
    }
    return valid;
  }

  /** Cek apakah kunci masih diizinkan mencoba login. */
  check(key: string, now = Date.now()): { allowed: boolean; retryAfterSec: number } {
    const valid = this.prune(key, now);
    if (valid.length < this.maxAttempts) {
      return { allowed: true, retryAfterSec: 0 };
    }
    const oldest = valid[0];
    const retryAfterSec = Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000));
    return { allowed: false, retryAfterSec };
  }

  /** Catat satu percobaan login gagal untuk kunci tertentu. */
  recordFailure(key: string, now = Date.now()): void {
    const valid = this.prune(key, now);
    valid.push(now);
    this.attempts.set(key, valid);
  }

  /** Hapus catatan kegagalan setelah login berhasil. */
  reset(key: string): void {
    this.attempts.delete(key);
  }
}

export const loginRateLimiter = new LoginRateLimiter(10, 5 * 60 * 1000);
