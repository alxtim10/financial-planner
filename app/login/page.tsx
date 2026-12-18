import Image from "next/image";
import { redirect } from "next/navigation";
import { getCurrentUserId } from "@/lib/auth/session";
import LoginForm from "@/components/auth/LoginForm";

// Membaca cookie session saat request → render dinamis.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Masuk — Tabungin",
  description: "Masuk untuk mengakses perencana keuangan Anda.",
};

/**
 * Halaman login (demo). Bila sudah login, langsung diarahkan ke dashboard.
 */
export default async function LoginPage() {
  const userId = await getCurrentUserId();
  if (userId) redirect("/");

  return (
    <div className="min-h-dvh bg-[var(--studio-mist)] text-[var(--ink)]">
      <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col justify-center px-4 py-10 pb-24">
        <header className="mb-6 flex flex-col gap-2">
          <Image
            src="/logo.png"
            alt="Tabungin"
            width={128}
            height={128}
            priority
            className="mb-2 h-24 w-24 self-center object-contain sm:h-28 sm:w-28"
          />
          <h1 className="text-[28px] font-semibold leading-tight tracking-[-0.02em] text-[var(--ink)]">
            Masuk ke Tabungin
          </h1>
          <p className="text-sm leading-relaxed text-[var(--slate)]">
            Masuk dengan kredensial Anda (<code className="text-xs">demo</code> /{" "}
            <code className="text-xs">demo1234</code>), atau tekan{" "}
            <span className="font-medium text-[var(--ink)]">Masuk dengan Akun Demo</span>{" "}
            untuk langsung mencoba aplikasi.
          </p>
        </header>

        <LoginForm />

        <p className="mt-5 text-center text-xs text-[var(--slate)]">
          Simulasi edukatif, bukan nasihat keuangan tersertifikasi.
        </p>
      </div>
    </div>
  );
}
