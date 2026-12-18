"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Wallet, TrendingDown, PiggyBank, Loader2, CheckCircle2, Info, Sparkles } from "lucide-react";
import { formatThousands, parseThousands } from "@/lib/format/rupiahInput";
import type { ParsedExpensesResult } from "@/lib/ml/types";

/** Field yang dikelola form beserta metadata tampilannya. */
type FieldKey = "income" | "expense" | "currentSavings";

interface FieldConfig {
  key: FieldKey;
  label: string;
  hint: string;
  icon: typeof Wallet;
  /** Catatan penjelas opsional yang tampil di bawah field (mis. cakupan pengeluaran). */
  note?: string;
}

const FIELDS: FieldConfig[] = [
  {
    key: "income",
    label: "Pemasukan bulanan",
    hint: "Total penghasilan rutin per bulan.",
    icon: Wallet,
  },
  {
    key: "expense",
    label: "Pengeluaran bulanan",
    hint: "Rata-rata pengeluaran rutin per bulan.",
    icon: TrendingDown,
    note: "Sertakan juga utang/angsuran (mis. cicilan KPR, kendaraan) dan bagi rata pengeluaran yang tidak tiap bulan (mis. pajak kendaraan tahunan ÷ 12) agar estimasi lebih akurat.",
  },
  {
    key: "currentSavings",
    label: "Tabungan saat ini",
    hint: "Total dana yang sudah Anda miliki.",
    icon: PiggyBank,
  },
];

type FormValues = Record<FieldKey, string>;
type FieldErrors = Partial<Record<FieldKey, string>>;

const EMPTY_VALUES: FormValues = { income: "", expense: "", currentSavings: "" };

/**
 * Validasi satu field: wajib diisi, harus angka, dan tidak negatif (Req 1.2).
 * Nilai `value` adalah string bergrup ribuan; divalidasi via angka terparsir.
 * Mengembalikan pesan error dalam Bahasa Indonesia atau `undefined` bila valid.
 */
function validateField(value: string): string | undefined {
  if (value.trim() === "") return "Wajib diisi.";
  const n = parseThousands(value);
  if (n === null) return "Harus berupa angka.";
  if (n < 0) return "Tidak boleh negatif.";
  return undefined;
}

/**
 * ProfileForm — form onboarding Financial_Profile (income, expense, currentSavings).
 * Memvalidasi di sisi klien lalu mengirim POST /api/profile. Pada sukses (201)
 * pengguna diarahkan ke /investment; pada error, pesan dari API ditampilkan.
 */
export default function ProfileForm() {
  const router = useRouter();
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [nlpNote, setNlpNote] = useState("");
  const [nlpLoading, setNlpLoading] = useState(false);
  const [nlpError, setNlpError] = useState<string | null>(null);
  const [nlpParsed, setNlpParsed] = useState<ParsedExpensesResult | null>(null);

  async function handleParseNote() {
    const trimmed = nlpNote.trim();
    if (!trimmed || nlpLoading) return;
    setNlpLoading(true);
    setNlpError(null);
    try {
      const res = await fetch("/api/ml/parse-expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: trimmed }),
      });
      if (!res.ok) {
        let msg = "Gagal menganalisis catatan.";
        try {
          const data = await res.json();
          if (data?.error) msg = data.error;
        } catch {
          /* abaikan */
        }
        setNlpError(msg);
        return;
      }
      const data = (await res.json()) as ParsedExpensesResult;
      setNlpParsed(data);
    } catch {
      setNlpError("Gagal terhubung ke layanan NLP.");
    } finally {
      setNlpLoading(false);
    }
  }

  function handleApplyNlp() {
    if (!nlpParsed) return;
    setValues((prev) => ({
      income:
        nlpParsed.suggestedIncome > 0
          ? formatThousands(String(nlpParsed.suggestedIncome))
          : prev.income,
      expense:
        nlpParsed.suggestedExpense > 0
          ? formatThousands(String(nlpParsed.suggestedExpense))
          : prev.expense,
      currentSavings:
        nlpParsed.suggestedSavings > 0
          ? formatThousands(String(nlpParsed.suggestedSavings))
          : prev.currentSavings,
    }));
    setErrors({});
  }

  function updateField(key: FieldKey, value: string) {
    // Simpan nilai yang sudah bergrup ribuan agar tampil live saat mengetik.
    setValues((prev) => ({ ...prev, [key]: formatThousands(value) }));
    // Bersihkan error field ini begitu pengguna mengetik ulang.
    setErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
    if (apiError) setApiError(null);
  }

  /** Jalankan validasi seluruh field; return true bila semuanya valid. */
  function validateAll(): boolean {
    const next: FieldErrors = {};
    for (const { key } of FIELDS) {
      const msg = validateField(values[key]);
      if (msg) next[key] = msg;
    }
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setApiError(null);

    if (!validateAll()) return;

    setSubmitting(true);
    try {
      const res = await fetch("/api/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          income: parseThousands(values.income),
          expense: parseThousands(values.expense),
          currentSavings: parseThousands(values.currentSavings),
        }),
      });

      if (res.status === 201) {
        setSuccess(true);
        // Beri jeda singkat agar umpan balik sukses terlihat, lalu kembali ke dashboard.
        router.push("/");
        return;
      }

      // Error dari API — tampilkan pesan { error } bila ada.
      let msg = "Gagal menyimpan profil. Coba lagi sebentar.";
      try {
        const data = await res.json();
        if (data?.error) msg = data.error;
      } catch {
        /* body bukan JSON, pakai pesan default */
      }
      setApiError(msg);
    } catch {
      setApiError("Gagal terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className="flex flex-col gap-5 rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none sm:p-7"
    >
      {/* Smart Input NLP Pengeluaran Bahasa Indonesia */}
      <div className="flex flex-col gap-3 rounded-[20px] bg-[var(--studio-mist)] p-4">
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--ink)]">
            <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[var(--accent-link)]" />
            Isi cepat dari catatan Bahasa Indonesia (NLP)
          </span>
        </div>
        <textarea
          rows={2}
          value={nlpNote}
          onChange={(e) => setNlpNote(e.target.value)}
          placeholder="Contoh: gaji 15jt, cicilan KPR 4.2jt, makan 2.5jt, pajak motor 600rb/tahun, tabungan 30jt"
          aria-label="Catatan keuangan Bahasa Indonesia"
          className="w-full rounded-[14px] border border-[var(--field-border)] bg-[var(--gallery-white)] px-3.5 py-2.5 text-base text-[var(--ink)] placeholder:text-[var(--slate)]"
        />
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleParseNote}
            disabled={nlpLoading || nlpNote.trim().length < 2}
            className="ui-secondary-action"
          >
            {nlpLoading ? "Menganalisis..." : "Analisis catatan"}
          </button>
          {nlpParsed && nlpParsed.items.length > 0 && (
            <button
              type="button"
              onClick={handleApplyNlp}
              className="ui-primary-action"
            >
              Terapkan ke form
            </button>
          )}
        </div>
        {nlpError && <p className="text-xs text-[var(--danger-fg)]">{nlpError}</p>}
        {nlpParsed && nlpParsed.items.length > 0 && (
          <ul className="flex flex-wrap gap-1.5 text-[11px]">
            {nlpParsed.items.map((item, idx) => (
              <li
                key={`${item.raw}-${idx}`}
                className="rounded-full border border-[var(--hairline)] bg-[var(--gallery-white)] px-2.5 py-1 text-[var(--ink)]"
              >
                {item.label}: <span className="font-semibold">{item.category}</span>
                {item.isAnnual ? " (÷12)" : ""}
              </li>
            ))}
          </ul>
        )}
      </div>

      {FIELDS.map(({ key, label, hint, icon: Icon, note }) => {
        const error = errors[key];
        // Pratinjau kini cukup mencerminkan nilai bergrup yang sedang diketik.
        const preview = values[key] ? `Rp ${values[key]}` : null;
        const errorId = `${key}-error`;
        const hintId = `${key}-hint`;
        return (
          <div key={key} className="flex flex-col gap-1.5">
            <label
              htmlFor={key}
              className="text-sm font-medium text-[var(--ink)]"
            >
              {label}
            </label>
            <div
              className={`flex min-h-[44px] items-center gap-2.5 rounded-[16px] border bg-[var(--gallery-white)] px-3.5 transition-colors focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20 ${
                error
                  ? "border-[var(--danger-fg)]"
                  : "border-[var(--field-border)] focus-within:border-[var(--focus-ring)]"
              }`}
            >
              <Icon aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--slate)]" />
              <span className="shrink-0 text-sm text-[var(--slate)]">Rp</span>
              <input
                id={key}
                name={key}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                value={values[key]}
                onChange={(e) => updateField(key, e.target.value)}
                placeholder="0"
                aria-invalid={error ? true : undefined}
                aria-describedby={error ? errorId : hintId}
                className="min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] tabular-nums placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
              />
            </div>
            {error ? (
              <p id={errorId} className="text-xs text-[var(--danger-fg)]">
                {error}
              </p>
            ) : (
              <p id={hintId} className="text-xs text-[var(--slate)] tabular-nums">
                {preview ? preview : hint}
              </p>
            )}
            {note && (
              <div className="mt-1 flex items-start gap-2 rounded-[16px] bg-[var(--studio-mist)] px-3.5 py-2.5">
                <Info aria-hidden="true" className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[var(--accent-link)]" />
                <p className="text-xs leading-relaxed text-[var(--slate)]">{note}</p>
              </div>
            )}
          </div>
        );
      })}

      {apiError && (
        <p role="alert" className="ui-status-danger">
          {apiError}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting || success}
        className="ui-primary-action w-full"
      >
        {success ? (
          <>
            <CheckCircle2 aria-hidden="true" className="h-4 w-4" />
            Profil tersimpan
          </>
        ) : submitting ? (
          <>
            <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
            Menyimpan...
          </>
        ) : (
          "Simpan profil"
        )}
      </button>
    </form>
  );
}
