"use client";

import { useState } from "react";
import {
  Pencil,
  Target,
  CalendarClock,
  Loader2,
  Check,
  X,
} from "lucide-react";
import { formatThousands, parseThousands } from "@/lib/format/rupiahInput";

interface GoalEditorProps {
  /**
   * Bila disediakan → mode EDIT (PATCH /api/goal tujuan ini). Bila tidak →
   * mode TAMBAH (POST /api/goal membuat tujuan baru).
   */
  goalId?: string;
  /** Nilai awal nama (mode "ubah"); `null`/undefined → kosong. */
  initialName?: string | null;
  /** Nilai awal target (Rupiah, mode "ubah"); `null`/undefined → kosong. */
  initialTargetAmount?: number | null;
  /** Nilai awal jangka waktu (bulan, mode "ubah"); `null`/undefined → kosong. */
  initialHorizonMonths?: number | null;
  /** Surface form: "mist" untuk mode tambah di white band, "white" saat edit di kartu mist. */
  surface?: "mist" | "white";
  /** Dipanggil setelah Goal berhasil disimpan (POST 201 / PATCH 200). */
  onSaved: () => void;
  /** Bila disediakan, tampilkan tombol "Batal". */
  onCancel?: () => void;
}

type FieldKey = "targetAmount" | "horizonMonths";
type FieldErrors = Partial<Record<FieldKey, string>>;

/**
 * Validasi targetAmount: wajib, angka berhingga, dan > 0 (mirror server, Req 5.3).
 * `value` berupa string bergrup ribuan; divalidasi via angka terparsir.
 */
function validateTarget(value: string): string | undefined {
  if (value.trim() === "") return "Wajib diisi.";
  const n = parseThousands(value);
  if (n === null || !Number.isFinite(n)) return "Harus berupa angka.";
  if (n <= 0) return "Harus lebih besar dari 0.";
  return undefined;
}

/**
 * Validasi horizonMonths: wajib, bilangan bulat positif (mirror server, Req 5.4).
 */
function validateHorizon(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "") return "Wajib diisi.";
  const n = Number(trimmed);
  if (!Number.isFinite(n)) return "Harus berupa angka.";
  if (n <= 0) return "Harus lebih besar dari 0.";
  if (!Number.isInteger(n)) return "Harus dalam bulan bulat (mis. 60).";
  return undefined;
}

/**
 * GoalEditor — form set/ubah Tujuan Aktif dari dashboard (Req 5).
 *
 * Field: `name` (opsional), `targetAmount` (Rupiah bergrup ribuan) dan
 * `horizonMonths` (bulan, bilangan bulat). Validasi klien mencerminkan server
 * (target > 0; horizon bilangan bulat > 0) dan mencegah submit bila tidak
 * valid. Submit → POST /api/goal `{ name: name.trim() || null, targetAmount,
 * horizonMonths }`; sukses (201) → `onSaved()`. Gagal → pesan error ramah
 * tanpa menghapus input pengguna. Pola input & token visual identik dengan
 * `GoalForm`/`BudgetForm` (Miami blue).
 */
export default function GoalEditor({
  goalId,
  initialName,
  initialTargetAmount,
  initialHorizonMonths,
  surface = "mist",
  onSaved,
  onCancel,
}: GoalEditorProps) {
  const [name, setName] = useState(initialName ?? "");
  const [targetAmount, setTargetAmount] = useState(
    initialTargetAmount != null && Number.isFinite(initialTargetAmount)
      ? formatThousands(String(initialTargetAmount))
      : ""
  );
  const [horizonMonths, setHorizonMonths] = useState(
    initialHorizonMonths != null && Number.isFinite(initialHorizonMonths)
      ? String(initialHorizonMonths)
      : ""
  );
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);

  function validateAll(): boolean {
    const next: FieldErrors = {};
    const targetErr = validateTarget(targetAmount);
    if (targetErr) next.targetAmount = targetErr;
    const horizonErr = validateHorizon(horizonMonths);
    if (horizonErr) next.horizonMonths = horizonErr;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    setApiError(null);
    if (!validateAll()) return;

    const target = parseThousands(targetAmount) ?? 0;
    const horizon = Number(horizonMonths.trim());
    const trimmedName = name.trim();

    const isEdit = typeof goalId === "string" && goalId !== "";
    setSubmitting(true);
    try {
      const res = await fetch("/api/goal", {
        method: isEdit ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEdit ? { id: goalId } : {}),
          name: trimmedName || null,
          targetAmount: target,
          horizonMonths: horizon,
        }),
      });

      // POST → 201 (create); PATCH → 200 (update).
      if (res.status === 201 || res.status === 200) {
        onSaved();
        return;
      }

      let msg = "Gagal menyimpan tujuan. Coba lagi sebentar.";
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

  // Pratinjau mencerminkan nilai bergrup yang sedang diketik.
  const targetPreview = targetAmount ? `Rp ${targetAmount}` : null;

  const formSurfaceClass =
    surface === "white"
      ? "border border-[var(--hairline)] bg-[var(--gallery-white)]"
      : "bg-[var(--studio-mist)]";

  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={`flex flex-col gap-5 rounded-[28px] p-6 shadow-none sm:p-8 ${formSurfaceClass}`}
    >
      {/* Nama tujuan (opsional) */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="goalName" className="text-sm font-medium text-[var(--ink)]">
          Nama tujuan <span className="font-normal text-[var(--slate)]">(opsional)</span>
        </label>
        <div className="flex min-h-[44px] items-center gap-2.5 rounded-[16px] border border-[var(--field-border)] bg-[var(--gallery-white)] px-3.5 transition-colors focus-within:border-[var(--focus-ring)] focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20">
          <Pencil aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--slate)]" />
          <input
            id="goalName"
            name="goalName"
            type="text"
            autoComplete="off"
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              if (apiError) setApiError(null);
            }}
            placeholder="mis. Beli Rumah"
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none"
          />
        </div>
      </div>

      {/* Target dana */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="targetAmount" className="text-sm font-medium text-[var(--ink)]">
          Target dana
        </label>
        <div
          className={`flex min-h-[44px] items-center gap-2.5 rounded-[16px] border bg-[var(--gallery-white)] px-3.5 transition-colors focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20 ${
            errors.targetAmount
              ? "border-[var(--danger-fg)]"
              : "border-[var(--field-border)] focus-within:border-[var(--focus-ring)]"
          }`}
        >
          <Target aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--slate)]" />
          <span className="shrink-0 text-sm text-[var(--slate)]">Rp</span>
          <input
            id="targetAmount"
            name="targetAmount"
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={targetAmount}
            onChange={(e) => {
              setTargetAmount(formatThousands(e.target.value));
              if (errors.targetAmount) setErrors((p) => ({ ...p, targetAmount: undefined }));
              if (apiError) setApiError(null);
            }}
            placeholder="100.000.000"
            aria-invalid={errors.targetAmount ? true : undefined}
            aria-describedby={errors.targetAmount ? "targetAmount-error" : "targetAmount-hint"}
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] tabular-nums placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
        </div>
        {errors.targetAmount ? (
          <p id="targetAmount-error" className="text-xs text-[var(--danger-fg)]">
            {errors.targetAmount}
          </p>
        ) : (
          <p id="targetAmount-hint" className="text-xs text-[var(--slate)] tabular-nums">
            {targetPreview ? targetPreview : "Nominal yang ingin Anda capai."}
          </p>
        )}
      </div>

      {/* Jangka waktu */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="horizonMonths" className="text-sm font-medium text-[var(--ink)]">
          Jangka waktu <span className="font-normal text-[var(--slate)]">(bulan)</span>
        </label>
        <div
          className={`flex min-h-[44px] items-center gap-2.5 rounded-[16px] border bg-[var(--gallery-white)] px-3.5 transition-colors focus-within:ring-2 focus-within:ring-[var(--focus-ring)]/20 ${
            errors.horizonMonths
              ? "border-[var(--danger-fg)]"
              : "border-[var(--field-border)] focus-within:border-[var(--focus-ring)]"
          }`}
        >
          <CalendarClock aria-hidden="true" className="h-4 w-4 shrink-0 text-[var(--slate)]" />
          <input
            id="horizonMonths"
            name="horizonMonths"
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            value={horizonMonths}
            onChange={(e) => {
              setHorizonMonths(e.target.value);
              if (errors.horizonMonths) setErrors((p) => ({ ...p, horizonMonths: undefined }));
              if (apiError) setApiError(null);
            }}
            placeholder="60"
            aria-invalid={errors.horizonMonths ? true : undefined}
            aria-describedby={errors.horizonMonths ? "horizonMonths-error" : "horizonMonths-hint"}
            className="min-w-0 flex-1 bg-transparent text-base text-[var(--ink)] tabular-nums placeholder:text-[var(--slate)] focus:outline-none focus-visible:outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
          />
          <span className="shrink-0 text-sm text-[var(--slate)]">bulan</span>
        </div>
        {errors.horizonMonths ? (
          <p id="horizonMonths-error" className="text-xs text-[var(--danger-fg)]">
            {errors.horizonMonths}
          </p>
        ) : (
          <p id="horizonMonths-hint" className="text-xs text-[var(--slate)]">
            Berapa lama Anda ingin mencapai tujuan ini (dalam bulan).
          </p>
        )}
      </div>

      {apiError && (
        <p role="alert" className="ui-status-danger">
          {apiError}
        </p>
      )}

      <div className="flex flex-col gap-2.5 sm:flex-row-reverse">
        <button
          type="submit"
          disabled={submitting}
          className="ui-primary-action flex-1"
        >
          {submitting ? (
            <>
              <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
              Menyimpan...
            </>
          ) : (
            <>
              <Check aria-hidden="true" className="h-4 w-4" />
              {goalId ? "Simpan perubahan" : "Simpan tujuan"}
            </>
          )}
        </button>
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={submitting}
            className="ui-secondary-action"
          >
            <X aria-hidden="true" className="h-4 w-4" />
            Batal
          </button>
        )}
      </div>
    </form>
  );
}
