import ConsultantCard from "@/components/consultant/ConsultantCard";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { CONSULTANTS } from "@/lib/consultants";

export const metadata = {
  title: "Konsultan Keuangan — Tabungin",
  description:
    "Daftar konsultan keuangan yang bisa Anda hubungi untuk berkonsultasi lebih lanjut.",
};

/**
 * Halaman Konsultan Keuangan. Menampilkan daftar konsultan dari data statis
 * (`lib/consultants.ts`). Tiap kartu punya dua aksi: "Minta konsultasi"
 * (lead capture → `POST /api/bookings`, wajib login) dan "Hubungi" (kanal
 * eksternal WhatsApp/email/telepon).
 *
 * Tetap dirender statis (`showAccountControls={false}`) tanpa query DB.
 */
export default function ConsultantsPage() {
  return (
    <WorkspaceShell
      activePath="/consultants"
      showAccountControls={false}
      width="wide"
      title="Konsultan Keuangan"
      description="Pilih konsultan yang paling cocok, lalu kirim permintaan konsultasi (opsional sertakan ringkasan keuangan Anda) atau hubungi langsung lewat kanal eksternal."
      footerDisclaimer="Daftar ini bersifat informatif. Tabungin tidak memungut biaya dan bukan merupakan nasihat keuangan tersertifikasi."
    >
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {CONSULTANTS.map((c) => (
          <ConsultantCard key={c.id} consultant={c} />
        ))}
      </div>
    </WorkspaceShell>
  );
}
