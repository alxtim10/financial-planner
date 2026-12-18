import type { ReactNode } from "react";

export interface PageHeaderProps {
  /** Keterangan singkat di atas judul (polos tanpa pill dekoratif). */
  eyebrow?: string;
  /** Ikon opsional di samping eyebrow. */
  icon?: ReactNode;
  /** Judul utama halaman. */
  title: ReactNode;
  /** Penjelasan singkat di bawah judul. */
  description?: ReactNode;
  /** Aksi opsional di header. */
  actions?: ReactNode;
  /** Skala judul: hero (dashboard/pemasaran) atau page (formulir/wizard). */
  size?: "hero" | "page";
  /** Perataan teks header. */
  align?: "left" | "center";
}

/**
 * PageHeader — header editorial presentasional untuk halaman pengguna akhir.
 * Mengatur urutan eyebrow, judul, deskripsi, dan aksi secara konsisten.
 */
export default function PageHeader({
  eyebrow,
  icon,
  title,
  description,
  actions,
  size = "page",
  align = "left",
}: PageHeaderProps) {
  const isCentered = align === "center";
  const titleClass = size === "hero" ? "ui-hero-title" : "ui-section-title";

  return (
    <header
      className={`flex flex-col gap-4 ${
        isCentered ? "items-center text-center" : "items-start text-left"
      }`}
    >
      {(eyebrow || icon) && (
        <div
          className={`inline-flex items-center gap-2 text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)] sm:text-[19px] ${
            isCentered ? "justify-center" : ""
          }`}
        >
          {icon && (
            <span aria-hidden="true" className="inline-flex shrink-0 text-[var(--ink)]">
              {icon}
            </span>
          )}
          {eyebrow && <span>{eyebrow}</span>}
        </div>
      )}

      <h1 className={titleClass}>{title}</h1>

      {description && (
        <p
          className={`max-w-[60ch] text-[1.0625rem] leading-[1.47] tracking-[-0.015em] text-[var(--slate)] ${
            isCentered ? "mx-auto" : ""
          }`}
        >
          {description}
        </p>
      )}

      {actions && (
        <div
          className={`mt-2 flex flex-wrap items-center gap-3 ${
            isCentered ? "justify-center" : "justify-start"
          }`}
        >
          {actions}
        </div>
      )}
    </header>
  );
}
