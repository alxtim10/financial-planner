import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import PartnerOffers from "@/components/partner/PartnerOffers";
import WorkspaceShell from "@/components/ui/WorkspaceShell";
import { PARTNER_OFFERS, getPartnerOffers, type PartnerOffer } from "@/lib/partners";
import { isInstrumentCategory } from "@/lib/investment/allocation";

export const metadata = {
  title: "Partner Investasi — Tabungin",
  description:
    "Mulai berinvestasi lewat partner sesuai komposisi rekomendasi Anda. Konten partner, bukan penawaran resmi.",
};

/**
 * Halaman Partner Investasi.
 *
 * Menampilkan konten partner (placement) yang relevan dengan rekomendasi
 * pengguna. Kategori instrumen diteruskan lewat query `?c=RDPU,Saham/Indeks`
 * (comma-separated, kategori kanonik). Tanpa param valid → tampilkan semua
 * tawaran.
 */
export default async function PartnersPage({
  searchParams,
}: {
  searchParams: Promise<{ c?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawC = Array.isArray(params.c) ? params.c.join(",") : params.c ?? "";

  const categories: string[] = [];
  for (const part of rawC.split(",")) {
    const cat = part.trim();
    if (isInstrumentCategory(cat) && !categories.includes(cat)) {
      categories.push(cat);
    }
  }

  let offers: PartnerOffer[];
  if (categories.length > 0) {
    const seen = new Set<string>();
    offers = [];
    for (const cat of categories) {
      for (const offer of getPartnerOffers(cat as Parameters<typeof getPartnerOffers>[0])) {
        if (!seen.has(offer.id)) {
          seen.add(offer.id);
          offers.push(offer);
        }
      }
    }
  } else {
    offers = PARTNER_OFFERS;
  }

  return (
    <WorkspaceShell
      activePath="/partners"
      showAccountControls={false}
      width="standard"
      title="Partner Investasi"
      description={
        categories.length > 0
          ? "Tawaran berikut dipilih sesuai komposisi instrumen pada rekomendasi Anda."
          : "Berikut tawaran dari partner untuk berbagai jenis instrumen investasi."
      }
      actions={
        <Link href="/investment" className="ui-secondary-action w-full sm:w-auto">
          <ArrowLeft aria-hidden="true" className="h-4 w-4" />
          Kembali ke Investasi
        </Link>
      }
    >
      <PartnerOffers offers={offers} />
    </WorkspaceShell>
  );
}
