import type { ReactNode } from "react";

export interface StatusNoticeProps {
  /** Jenis pesan status semantik. */
  tone: "info" | "success" | "warning" | "danger";
  /** Judul opsional di atas isi pesan. */
  title?: string;
  /** Ikon pendamping agar status tidak hanya mengandalkan warna. */
  icon: ReactNode;
  /** Pengumuman live region untuk perubahan status dinamis. */
  live?: "polite" | "assertive";
  children: ReactNode;
  className?: string;
}

const TONE_CLASSES: Record<NonNullable<StatusNoticeProps["tone"]>, string> = {
  info: "ui-status-info",
  success: "ui-status-success",
  warning: "ui-status-warning",
  danger: "ui-status-danger",
};

/**
 * StatusNotice — penyajian seragam untuk pesan info, success, warning, dan danger.
 * Selalu menyertakan ikon dan teks, serta mendukung live region bila dinamis.
 */
export default function StatusNotice({
  tone,
  title,
  icon,
  live,
  children,
  className = "",
}: StatusNoticeProps) {
  const role =
    tone === "danger" || live === "assertive"
      ? "alert"
      : live === "polite"
        ? "status"
        : undefined;

  return (
    <div
      role={role}
      aria-live={live}
      className={`${TONE_CLASSES[tone]} ${className}`.trim()}
    >
      <span aria-hidden="true" className="mt-0.5 inline-flex shrink-0">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        {title && <p className="mb-0.5 font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
