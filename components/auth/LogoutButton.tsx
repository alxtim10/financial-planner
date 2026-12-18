"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut, Loader2 } from "lucide-react";

/**
 * LogoutButton — tombol logout. POST /api/auth/logout lalu arahkan ke /login.
 */
export default function LogoutButton({ className }: { className?: string }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function onLogout() {
    if (loading) return;
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      /* abaikan — tetap arahkan ke login */
    } finally {
      router.push("/login");
      router.refresh();
    }
  }

  return (
    <button
      type="button"
      onClick={onLogout}
      disabled={loading}
      className={
        className ??
        "inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--gallery-white)] px-3.5 text-xs font-medium text-[var(--ink)] transition-colors hover:bg-[var(--studio-mist)] disabled:cursor-not-allowed disabled:text-[var(--slate)]"
      }
    >
      {loading ? (
        <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
      ) : (
        <LogOut aria-hidden="true" className="h-3.5 w-3.5" />
      )}
      Keluar
    </button>
  );
}
