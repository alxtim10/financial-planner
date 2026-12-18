"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, LogIn, User } from "lucide-react";

/**
 * LoginForm — form login username + password (demo).
 * POST /api/auth/login; sukses → redirect ke dashboard. Error → tampilkan pesan.
 */
export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setError(null);

    // Mode bypass (demo): tidak ada validasi — input apa pun (termasuk kosong)
    // diteruskan. Server menerima semuanya dan auto-provision bila perlu.
    setSubmitting(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: username.trim(), password }),
      });

      if (res.ok) {
        router.push("/");
        router.refresh();
        return;
      }

      let msg = "Gagal login. Coba lagi sebentar.";
      try {
        const data = await res.json();
        if (data?.error) msg = data.error;
      } catch {
        /* body bukan JSON */
      }
      setError(msg);
    } catch {
      setError("Gagal terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none sm:p-8"
    >
      <div className="flex flex-col gap-1.5">
        <label htmlFor="username" className="text-sm font-medium text-[var(--ink)]">
          Username
        </label>
        <div className="flex min-h-[44px] items-center gap-2.5 rounded-[16px] border border-[var(--field-border)] bg-[var(--gallery-white)] px-3.5 transition-colors focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20">
          <User aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--slate)]" />
          <input
            id="username"
            name="username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => {
              setUsername(e.target.value);
              if (error) setError(null);
            }}
            placeholder="demo"
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none"
          />
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-medium text-[var(--ink)]">
          Password
        </label>
        <div className="flex min-h-[44px] items-center gap-2.5 rounded-[16px] border border-[var(--field-border)] bg-[var(--gallery-white)] px-3.5 transition-colors focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20">
          <Lock aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--slate)]" />
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError(null);
            }}
            placeholder="••••••••"
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none"
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="ui-status-danger">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="ui-primary-action w-full"
      >
        {submitting ? (
          <>
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Masuk...
          </>
        ) : (
          <>
            <LogIn aria-hidden="true" className="h-4 w-4" />
            Masuk
          </>
        )}
      </button>
    </form>
  );
}
