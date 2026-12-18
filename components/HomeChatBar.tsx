"use client";

import { useState } from "react";
import { ArrowUp, Sparkles } from "lucide-react";
import { emitOpenChat } from "@/lib/chat/openChat";

/**
 * HomeChatBar — entry point tambahan ke asisten AI, bergaya "ask bar" ala
 * Gemini, dipasang di atas ringkasan profil pada dashboard.
 *
 * Perilaku: saat pengguna mengetik lalu menekan Enter (atau menekan tombol
 * kirim), bar memancarkan event global `tabungin:open-chat` berisi teks tadi.
 * ChatDrawer (di layout) menangkapnya → membuka panel chat dan meneruskan teks
 * sebagai prompt pertama yang langsung dikirim. Bar ini TIDAK memanggil API
 * sendiri; ia hanya pintu masuk ke ChatDrawer/ChatInterface yang sudah ada.
 */
export default function HomeChatBar() {
  const [value, setValue] = useState("");

  function submit() {
    const trimmed = value.trim();
    if (!trimmed) return;
    emitOpenChat(trimmed);
    setValue("");
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    submit();
  }

  return (
    <section aria-label="Tanya asisten AI">
      <form
        onSubmit={onSubmit}
        className="flex items-center gap-2 rounded-full border border-[var(--hairline)] bg-[var(--gallery-white)] px-3 py-1.5 transition-colors focus-within:border-[var(--accent-link)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20"
      >
        <span
          aria-hidden="true"
          className="flex h-9 w-9 shrink-0 items-center justify-center text-[var(--ink)]"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <input
          type="text"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Tanya apa saja soal keuangan Anda..."
          aria-label="Tulis pertanyaan untuk asisten AI"
          className="min-w-0 flex-1 bg-transparent px-1 text-base text-[var(--ink)] placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none"
        />
        <button
          type="submit"
          disabled={!value.trim()}
          aria-label="Buka asisten AI dengan pertanyaan ini"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-[var(--on-accent)] transition-colors duration-200 hover:bg-[var(--accent-hover)] disabled:cursor-not-allowed disabled:bg-[var(--control-gray)] disabled:text-[var(--slate)]"
        >
          <ArrowUp aria-hidden="true" className="h-5 w-5" strokeWidth={2.25} />
        </button>
      </form>
      <p className="mt-1.5 px-4 text-xs text-[var(--slate)]">
        Tekan Enter untuk membuka asisten AI dengan pertanyaan Anda.
      </p>
    </section>
  );
}
