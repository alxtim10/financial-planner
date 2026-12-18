import ProfileGate from "@/components/profile/ProfileGate";
import PlannerWizard from "@/components/planner/PlannerWizard";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro } from "@/lib/billing/plan";
import { prisma } from "@/lib/db";

// Dilindungi Profile_Gate yang melakukan query DB (Prisma) saat request.
// Paksa render dinamis agar `next build` tidak melakukan query DB saat
// prerender/static generation (build tidak boleh bergantung pada DB).
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Perencanaan Anggaran — Tabungin",
  description:
    "Pilih metode penganggaran preset, tetapkan jumlah dasar, dan lihat alokasi anggaran per pos secara edukatif.",
};

/**
 * Halaman Planner (Budget_Planner). Server component yang dilindungi Profile_Gate
 * (Req 1.1, 1.2, 1.3): bila Financial_Profile belum ada, pengguna diarahkan ke
 * `/profile`. Logika alur (Preset → Anggaran → Hasil) berada di komponen client
 * `PlannerWizard`.
 */
export default async function PlannerPage() {
  const userId = await getCurrentUserId();
  const user = userId
    ? await prisma.user.findUnique({ where: { id: userId } })
    : null;
  const pro = isPro(user?.plan);
  const admin = isAdmin(user?.username);

  return (
    <ProfileGate>
      <WorkspaceShell
        activePath="/planner"
        width="standard"
        pro={pro}
        admin={admin}
        title="Perencanaan Anggaran"
        description="Pilih metode penganggaran preset, gunakan atau timpa jumlah dasar dari profil Anda, lalu lihat rincian alokasi tiap pos beserta target tabungan."
      >
        <div className="rounded-[28px] bg-[var(--gallery-white)] p-5 sm:p-7">
          <PlannerWizard />
        </div>
      </WorkspaceShell>
    </ProfileGate>
  );
}
