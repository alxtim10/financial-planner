import Link from "next/link";
import { redirect } from "next/navigation";
import { Check } from "lucide-react";
import { prisma } from "@/lib/db";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro, chatDailyLimit, PRO_FEATURES } from "@/lib/billing/plan";
import { priceTiers } from "@/lib/billing/pricing";
import UpgradeButton from "@/components/billing/UpgradeButton";
import PricingCards from "@/components/billing/PricingCards";

// Membaca plan pengguna dari DB saat request → render dinamis.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Upgrade ke Pro — Tabungin",
  description: "Buka fitur lanjutan: kuota chat lebih besar & proyeksi investasi detail.",
};

/**
 * Halaman /upgrade — menjelaskan benefit Pro + tombol upgrade (demo).
 * Dipakai untuk menguji minat (willingness-to-pay) sebelum pasang pembayaran.
 */
export default async function UpgradePage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const user = await prisma.user.findUnique({ where: { id: userId } });
  const pro = isPro(user?.plan);
  const admin = isAdmin(user?.username);
  const freeLimit = chatDailyLimit("free");
  const proLimit = chatDailyLimit("pro");
  const tiers = priceTiers();

  return (
    <WorkspaceShell
      activePath="/upgrade"
      width="standard"
      pro={pro}
      admin={admin}
      title={pro ? "Kamu sudah di paket Pro" : "Buka fitur lanjutan dengan Pro"}
      description={
        pro
          ? "Terima kasih! Semua fitur lanjutan sudah aktif untuk akunmu."
          : "Dapatkan kuota chat AI lebih besar dan proyeksi investasi yang lebih rinci untuk perencanaan yang lebih matang."
      }
    >
      <div className="flex flex-col gap-5">
        <section className="flex flex-col gap-4 rounded-[28px] bg-[var(--gallery-white)] p-6 sm:p-7">
          <h2 className="text-base font-semibold text-[var(--ink)]">Yang kamu dapat</h2>
          <ul className="flex flex-col gap-2.5">
            {PRO_FEATURES.map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <span
                  aria-hidden="true"
                  className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--accent-soft)] text-[var(--accent-link)]"
                >
                  <Check className="h-3.5 w-3.5" />
                </span>
                <span className="text-sm leading-relaxed text-[var(--ink)]">{feature}</span>
              </li>
            ))}
          </ul>

          {/* Perbandingan kuota konkret */}
          <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
            <div className="rounded-[18px] bg-[var(--studio-mist)] px-4 py-3.5">
              <div className="text-xs text-[var(--slate)]">Chat harian — Free</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[var(--ink)]">
                {freeLimit.toLocaleString("id-ID")}
              </div>
            </div>
            <div className="rounded-[18px] border border-[var(--info-border)] bg-[var(--accent-soft)] px-4 py-3.5">
              <div className="text-xs font-medium text-[var(--info-fg)]">Chat harian — Pro</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-[var(--accent-link)]">
                {proLimit.toLocaleString("id-ID")}
              </div>
            </div>
          </div>
        </section>

        {/* Tier harga (uji minat; ilustratif) */}
        <section className="rounded-[28px] bg-[var(--gallery-white)] p-6 sm:p-7">
          <h2 className="mb-4 text-base font-semibold text-[var(--ink)]">Pilihan paket</h2>
          <PricingCards tiers={tiers} currentPlan={pro ? "pro" : "free"} />
        </section>

        <div className="rounded-[28px] bg-[var(--gallery-white)] p-6">
          {pro ? (
            <Link href="/investment" className="ui-primary-action w-full">
              Coba proyeksi detail di Investasi
            </Link>
          ) : (
            <UpgradeButton />
          )}
        </div>
      </div>
    </WorkspaceShell>
  );
}
