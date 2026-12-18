import ProfileGate from "@/components/profile/ProfileGate";
import InvestmentWizard from "@/components/investment/InvestmentWizard";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro } from "@/lib/billing/plan";
import { prisma } from "@/lib/db";

// Dilindungi Profile_Gate yang melakukan query DB (Prisma) saat request.
// Paksa render dinamis agar `next build` tidak melakukan query DB saat
// prerender/static generation (build tidak boleh bergantung pada DB).
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Perencanaan Investasi — Tabungin",
  description:
    "Tetapkan tujuan, isi survei risiko, dan dapatkan rekomendasi alokasi investasi edukatif.",
};

/**
 * Halaman Investment_Scope. Server component yang dilindungi Profile_Gate
 * (Req 1.3, 1.4): bila Financial_Profile belum ada, pengguna diarahkan ke
 * `/profile`. Logika alur (Goal → Survei → Rekomendasi) berada di komponen
 * client `InvestmentWizard`.
 */
export default async function InvestmentPage() {
  const userId = await getCurrentUserId();
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId } })
    : null;
  const pro = isPro(user?.plan);
  const admin = isAdmin(user?.username);

  return (
    <ProfileGate>
      <WorkspaceShell
        activePath="/investment"
        width="standard"
        pro={pro}
        admin={admin}
        title="Perencanaan Investasi"
        description="Tetapkan tujuan finansial, isi survei profil risiko singkat, lalu dapatkan rekomendasi alokasi beserta perkiraan kontribusi bulanan."
      >
        <div className="rounded-[28px] bg-[var(--gallery-white)] p-5 sm:p-7">
          <InvestmentWizard />
        </div>
      </WorkspaceShell>
    </ProfileGate>
  );
}
