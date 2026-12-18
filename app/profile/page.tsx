import { redirect } from "next/navigation";
import ProfileForm from "@/components/profile/ProfileForm";
import EmergencyFundCard from "@/components/profile/EmergencyFundCard";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { getLatestProfile } from "@/lib/profileGate";
import { getCurrentUserId, isAdmin } from "@/lib/auth/session";
import { isPro } from "@/lib/billing/plan";
import { prisma } from "@/lib/db";

// Halaman ini membaca Financial_Profile dari DB (Prisma) saat request untuk
// menampilkan indikator dana darurat; paksa render dinamis.
export const dynamic = "force-dynamic";

export const metadata = {
  title: "Profil Finansial — Tabungin",
  description: "Isi profil finansial dasar sebelum memulai perencanaan investasi.",
};

/**
 * Halaman onboarding Financial_Profile. Merupakan langkah wajib (gate) sebelum
 * mengakses Investment_Scope: pengguna mengisi pemasukan, pengeluaran, dan
 * tabungan saat ini terlebih dahulu. Bila profil sudah ada, tampilkan juga
 * indikator kesiapan dana darurat (Requirement 3.1).
 */
export default async function ProfilePage() {
  const userId = await getCurrentUserId();
  if (!userId) redirect("/login");

  const [profile, user] = await Promise.all([
    getLatestProfile(userId),
    prisma.user.findUnique({ where: { id: userId } }),
  ]);
  const pro = isPro(user?.plan);
  const admin = isAdmin(user?.username);

  return (
    <WorkspaceShell
      activePath="/profile"
      width="wide"
      pro={pro}
      admin={admin}
      title="Profil Finansial"
      description="Isi kondisi keuangan dasar Anda terlebih dahulu. Data ini menjadi dasar rekomendasi investasi dan wajib diisi sebelum melanjutkan ke perencanaan."
    >
      <div
        className={`grid grid-cols-1 items-start gap-5 ${
          profile ? "xl:grid-cols-12" : "max-w-[704px]"
        }`}
      >
        <div className={profile ? "xl:col-span-7" : ""}>
          <ProfileForm />
        </div>

        {profile && (
          <div className="xl:col-span-5">
            <EmergencyFundCard
              currentSavings={profile.currentSavings}
              expense={profile.expense}
              surface="white"
              className=""
            />
          </div>
        )}
      </div>
    </WorkspaceShell>
  );
}
