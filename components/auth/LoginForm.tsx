"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, LogIn, Sparkles, User } from "lucide-react";

/**
 * LoginForm — form login username + password (verifikasi scrypt) disertai
 * tombol eksplisit "Masuk dengan Akun Demo" agar tidak ada silent auth bypass.
 */
export default function LoginForm() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [submittingMode, setSubmittingMode] = useState<"credentials" | "demo" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);

  const submitting = submittingMode !== null;

  async function submitLogin(payload: { username: string; password: string } | { mode: "demo" }) {
    if (submitting) return;
    setError(null);
    setSubmittingMode("mode" in payload ? "demo" : "credentials");

    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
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
      setSubmittingMode(null);
    }
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    submitLogin({ username: username.trim(), password });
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

      <div className="flex flex-col gap-2.5">
        <button
          type="submit"
          disabled={submitting}
          className="ui-primary-action w-full"
        >
          {submittingMode === "credentials" ? (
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

        <button
          type="button"
          disabled={submitting}
          onClick={() => submitLogin({ mode: "demo" })}
          className="ui-secondary-action w-full"
        >
          {submittingMode === "demo" ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Membuka akun demo...
            </>
          ) : (
            <>
              <Sparkles aria-hidden="true" className="h-4 w-4" />
              Masuk dengan Akun Demo
            </>
          )}
        </button>
      </div>
    </form>
  );
}
