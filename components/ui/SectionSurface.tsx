import type { ReactNode } from "react";

export interface SectionSurfaceProps {
  /** Elemen HTML semantik pembungkus. */
  as?: "section" | "div" | "article";
  /** Latar surface: white (Gallery White), mist (Studio Mist), atau subtle (Paper Frost). */
  tone?: "white" | "mist" | "subtle";
  /** Tampilkan garis hairline 1px bila dibutuhkan pemisahan tambahan. */
  bordered?: boolean;
  /** Label aksesibel untuk section/article. */
  ariaLabel?: string;
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<SectionSurfaceProps["tone"]>, string> = {
  white: "bg-[var(--gallery-white)]",
  mist: "bg-[var(--studio-mist)]",
  subtle: "bg-[var(--surface-subtle)]",
};

/**
 * SectionSurface — Kartu Utama datar tanpa drop shadow dengan sudut 28px.
 * Pemisahan visual dicapai melalui perbedaan surface atau hairline 1px.
 */
export default function SectionSurface({
  as: Component = "section",
  tone = "white",
  bordered = false,
  ariaLabel,
  children,
  className = "",
}: SectionSurfaceProps) {
  return (
    <Component
      aria-label={ariaLabel}
      className={`rounded-[28px] p-6 shadow-none sm:p-8 ${TONE_CLASSES[tone]} ${
        bordered ? "border border-[var(--hairline)]" : ""
      } ${className}`.trim()}
    >
      {children}
    </Component>
  );
}
