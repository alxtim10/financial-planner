import type { ReactNode } from "react";

export interface PageShellProps {
  /** Lebar maksimal konten: compact (form/wizard), standard (pendukung), wide (dashboard). */
  width?: "compact" | "standard" | "wide";
  /** Latar belakang kanvas halaman: Gallery White atau Studio Mist. */
  tone?: "white" | "mist";
  children: ReactNode;
  className?: string;
}

const WIDTH_CLASSES: Record<NonNullable<PageShellProps["width"]>, string> = {
  compact: "max-w-[704px]",
  standard: "max-w-[960px]",
  wide: "max-w-[1120px]",
};

const TONE_CLASSES: Record<NonNullable<PageShellProps["tone"]>, string> = {
  white: "bg-[var(--gallery-white)]",
  mist: "bg-[var(--studio-mist)]",
};

/**
 * PageShell — container halaman server-compatible untuk menjaga padding responsif,
 * lebar baca konsisten, serta ruang aman terhadap tombol chat global.
 */
export default function PageShell({
  width = "standard",
  tone = "white",
  children,
  className = "",
}: PageShellProps) {
  return (
    <div className={`min-h-dvh ${TONE_CLASSES[tone]} text-[var(--ink)]`}>
      <div
        className={`mx-auto w-full ${WIDTH_CLASSES[width]} px-4 pt-10 pb-24 sm:px-6 sm:pt-14 lg:px-8 ${className}`.trim()}
      >
        {children}
      </div>
    </div>
  );
}
