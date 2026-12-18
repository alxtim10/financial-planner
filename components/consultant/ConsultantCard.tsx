import { MapPin, Star, Briefcase, MessageCircle, Mail, Phone } from "lucide-react";
import { buildContactHref, contactLabel } from "@/lib/consultants";
import ContactButton from "@/components/consultant/ContactButton";
import BookingRequest from "@/components/consultant/BookingRequest";
import type { FinancialConsultant, ContactMethod } from "@/types/consultant";

interface ConsultantCardProps {
  consultant: FinancialConsultant;
}

/** Ikon tombol kontak sesuai metode. */
const CONTACT_ICON: Record<ContactMethod, typeof MessageCircle> = {
  whatsapp: MessageCircle,
  email: Mail,
  phone: Phone,
};

/** Inisial dari nama untuk avatar sederhana (mis. "Rina Pratiwi" → "RP"). */
function initials(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? "")
    .join("");
}

/**
 * ConsultantCard — kartu profil konsultan (view-only) + tombol "Hubungi".
 *
 * Hanya menampilkan informasi dan membuka kanal kontak eksternal
 * (WhatsApp/email/telepon) lewat href. Tidak ada booking/penyimpanan data.
 */
export default function ConsultantCard({ consultant }: ConsultantCardProps) {
  const { id, name, title, specialties, bio, location, experienceYears, rating, contact } =
    consultant;
  const Icon = CONTACT_ICON[contact.method];
  const href = buildContactHref(contact);

  return (
    <article className="flex flex-col justify-between gap-4 rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none">
      <div className="flex flex-col gap-4">
        <div className="flex items-start gap-3.5">
          <span
            aria-hidden="true"
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--studio-mist)] text-sm font-semibold text-[var(--ink)]"
          >
            {initials(name)}
          </span>
          <div className="flex min-w-0 flex-col gap-0.5">
            <h2 className="text-base font-semibold text-[var(--ink)]">{name}</h2>
            <p className="text-sm text-[var(--slate)]">{title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--slate)]">
              <span className="flex items-center gap-1">
                <MapPin aria-hidden="true" className="h-3.5 w-3.5" />
                {location}
              </span>
              <span className="flex items-center gap-1">
                <Briefcase aria-hidden="true" className="h-3.5 w-3.5" />
                {experienceYears} tahun
              </span>
              <span className="flex items-center gap-1">
                <Star aria-hidden="true" className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                <span className="tabular-nums">
                  {rating.toLocaleString("id-ID", { minimumFractionDigits: 1 })}
                </span>
              </span>
            </div>
          </div>
        </div>

        <p className="text-sm leading-relaxed text-[var(--slate)]">{bio}</p>

        <ul className="flex flex-wrap gap-1.5">
          {specialties.map((s) => (
            <li
              key={s}
              className="rounded-full bg-[var(--studio-mist)] px-3 py-1 text-[11px] font-medium text-[var(--ink)]"
            >
              {s}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex flex-col gap-2 pt-1">
        <BookingRequest consultantId={id} consultantName={name} />
        <ContactButton href={href} consultantId={id} method={contact.method}>
          <Icon aria-hidden="true" className="h-4 w-4" />
          {contactLabel(contact.method)}
        </ContactButton>
      </div>
    </article>
  );
}
