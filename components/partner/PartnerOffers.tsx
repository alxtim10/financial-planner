"use client";

import { ExternalLink, Store } from "lucide-react";
import type { PartnerOffer } from "@/lib/partners";
import { trackClientEvent } from "@/lib/analytics/client";

interface PartnerOffersProps {
  /** Daftar tawaran partner yang akan ditampilkan (sudah difilter/dedupe pemanggil). */
  offers: PartnerOffer[];
}

/**
 * PartnerOffers — daftar konten partner (placement) yang bisa dipakai ulang.
 *
 * Ditandai jelas sebagai konten partner dan TERPISAH dari angka rekomendasi —
 * placement tidak memengaruhi komposisi/persentase alokasi (angka dihitung
 * mandiri oleh engine, bukan dari siapa yang beriklan). Klik tiap tawaran
 * dicatat lewat `partner_placement_clicked` (fire-and-forget).
 */
export default function PartnerOffers({ offers }: PartnerOffersProps) {
  /** Catat klik placement partner (fire-and-forget, tak mengganggu UX). */
  function handlePartnerClick(offer: PartnerOffer) {
    trackClientEvent("partner_placement_clicked", {
      partnerId: offer.id,
      category: offer.category,
    });
  }

  if (offers.length === 0) {
    return (
      <div className="rounded-[28px] border border-dashed border-[var(--hairline)] bg-[var(--gallery-white)] p-6 text-sm text-[var(--slate)] sm:p-7">
        Belum ada tawaran partner untuk kategori ini. Kembali dan coba kategori
        instrumen lain dari rekomendasi Anda.
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 rounded-[28px] border border-dashed border-[var(--hairline)] bg-[var(--gallery-white)] p-5 shadow-none sm:p-7">
      <div className="flex items-center gap-3">
        <span
          aria-hidden="true"
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[var(--studio-mist)] text-[var(--ink)]"
        >
          <Store className="h-4 w-4" />
        </span>
        <div className="flex flex-col">
          <span className="text-xs font-medium text-[var(--slate)]">Konten partner</span>
          <span className="text-base font-semibold text-[var(--ink)]">
            Mulai berinvestasi lewat partner
          </span>
        </div>
      </div>
      <p className="text-xs leading-relaxed text-[var(--slate)]">
        Tawaran berikut berasal dari partner dan{" "}
        <span className="font-medium text-[var(--ink)]">tidak memengaruhi</span>{" "}
        perhitungan komposisi/persentase pada rekomendasi Anda. Angka alokasi
        dihitung mandiri, bukan dari siapa yang beriklan.
      </p>
      <ul className="flex flex-col gap-2.5">
        {offers.map((offer) => (
          <li key={offer.id}>
            <a
              href={offer.referralUrl}
              target="_blank"
              rel="noopener noreferrer sponsored"
              onClick={() => handlePartnerClick(offer)}
              className="flex items-start justify-between gap-3 rounded-[18px] bg-[var(--studio-mist)] px-4 py-3.5 transition-colors hover:bg-[var(--surface-hover)]"
            >
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-medium text-[var(--accent-link)]">
                  {offer.ctaLabel}
                </span>
                <span className="text-xs font-medium text-[var(--ink)]">
                  {offer.partnerName} · {offer.productLabel}
                </span>
                <span className="text-[11px] leading-snug text-[var(--slate)]">
                  {offer.disclosure}
                </span>
              </span>
              <ExternalLink aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-[var(--slate)]" />
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
