"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, X } from "lucide-react";
import ChatInterface from "@/components/ChatInterface";
import { trackClientEvent } from "@/lib/analytics/client";
import { onOpenChat } from "@/lib/chat/openChat";

/**
 * ChatDrawer membungkus <ChatInterface /> sebagai panel geser dari kanan.
 *
 * Bersifat self-contained: merender tombol pemicu (trigger) sendiri DAN panel,
 * dengan state buka/tutup dikelola internal via useState. Dengan begitu komponen
 * bisa langsung di-mount di `app/layout.tsx` (Task 8.2 akan memosisikan trigger
 * di sudut kanan atas). Logika/stream `ChatInterface` tidak diubah sama sekali.
 *
 * Props (semua opsional):
 * - triggerClassName: kelas tambahan untuk tombol pemicu (mis. penempatan fixed
 *   di sudut kanan atas oleh layout).
 * - triggerLabel: aria-label tombol pemicu (default "Buka asisten AI").
 * - ariaLabel: aria-label panel dialog (default "Asisten AI").
 * - defaultOpen: apakah drawer terbuka saat pertama render (default false).
 */
export interface ChatDrawerProps {
  triggerClassName?: string;
  triggerLabel?: string;
  ariaLabel?: string;
  defaultOpen?: boolean;
}

export default function ChatDrawer({
  triggerClassName = "",
  triggerLabel = "Buka asisten AI",
  ariaLabel = "Asisten AI",
  defaultOpen = false,
}: ChatDrawerProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  // Prompt pertama yang diminta entry point lain (mis. chat bar homepage).
  // Diteruskan ke ChatInterface untuk dikirim otomatis sekali.
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const close = useCallback(() => setIsOpen(false), []);
  const open = useCallback(() => {
    setIsOpen(true);
    trackClientEvent("chat_opened");
  }, []);

  // Dengarkan permintaan membuka chat dari komponen lain (chat bar homepage).
  // Bila disertai prompt, buka drawer sekaligus kirim prompt itu otomatis.
  useEffect(() => {
    return onOpenChat(({ prompt }) => {
      setInitialPrompt(prompt && prompt.trim() !== "" ? prompt : null);
      open();
    });
  }, [open]);

  // Tutup via Escape; listener dibersihkan saat unmount / saat drawer tertutup.
  useEffect(() => {
    if (!isOpen) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") close();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [isOpen, close]);

  // Pindahkan fokus ke panel saat drawer terbuka (a11y).
  useEffect(() => {
    if (isOpen) {
      panelRef.current?.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previous;
    };
  }, [isOpen]);

  return (
    <>
      {/* Tombol pemicu */}
      <button
        type="button"
        onClick={open}
        aria-label={triggerLabel}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className={
          "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-black/10 bg-[var(--ink)]/90 px-4 text-sm font-medium text-white backdrop-blur-md transition-colors duration-200 hover:bg-[var(--ink)] " +
          triggerClassName
        }
      >
        <MessageCircle aria-hidden="true" className="h-4 w-4 shrink-0" />
        <span className="hidden sm:inline">Tanya AI</span>
      </button>

      {/* Backdrop */}
      <div
        aria-hidden="true"
        onClick={close}
        className={
          "fixed inset-0 z-40 bg-black/40 transition-opacity duration-300 " +
          (isOpen ? "opacity-100" : "pointer-events-none opacity-0")
        }
      />

      {/* Panel geser */}
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label={ariaLabel}
        tabIndex={-1}
        className={
          "fixed inset-y-0 right-0 z-50 flex h-dvh w-full max-w-md flex-col border-l border-[var(--hairline)] bg-[var(--gallery-white)] transition-transform duration-300 ease-out focus:outline-none " +
          (isOpen ? "translate-x-0" : "translate-x-full")
        }
      >
        {/* Tombol tutup mengambang di atas header ChatInterface */}
        <button
          type="button"
          onClick={close}
          aria-label="Tutup asisten AI"
          className="absolute right-2 top-2 z-20 flex h-11 w-11 items-center justify-center rounded-full text-[var(--slate)] transition-colors hover:bg-[var(--studio-mist)] hover:text-[var(--ink)]"
        >
          <X aria-hidden="true" className="h-5 w-5" />
        </button>

        {/* Bungkus ChatInterface agar mengisi tinggi panel tanpa double-scroll.
            ChatInterface sendiri sudah `h-dvh flex flex-col`; container ini
            mengurungnya dengan `h-full overflow-hidden`. */}
        <div className="h-full overflow-hidden">
          <ChatInterface
            initialPrompt={initialPrompt}
            onInitialPromptConsumed={() => setInitialPrompt(null)}
          />
        </div>
      </div>
    </>
  );
}
