"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  CalendarClock,
  Pencil,
  Plus,
  Trash2,
  Loader2,
} from "lucide-react";
import GoalEditor from "@/components/goal/GoalEditor";

/** Bentuk tujuan terserialisasi yang mengalir dari dashboard (tanpa createdAt). */
export interface GoalView {
  id: string;
  name: string | null;
  targetAmount: number;
  horizonMonths: number;
}

interface GoalsListCardProps {
  /** Semua tujuan milik pengguna (terbaru dulu). */
  goals: GoalView[];
}

/** Format nominal ke Rupiah id-ID (mis. 100000000 → "Rp 100.000.000"). */
function formatRupiah(value: number): string {
  return `Rp ${Math.round(value).toLocaleString("id-ID")}`;
}

/** Format jangka waktu bulan menjadi label ramah. */
function formatMonths(months: number): string {
  const m = Math.round(months);
  if (m < 12) return `${m} bulan`;
  const years = Math.floor(m / 12);
  const rem = m % 12;
  const yearPart = `${years} tahun`;
  const detail = rem === 0 ? yearPart : `${yearPart} ${rem} bulan`;
  return `${m} bulan (${detail})`;
}

/**
 * GoalsListCard — panel daftar tujuan (multi-tujuan) pada workspace dashboard.
 *
 * Menampilkan semua tujuan pengguna dalam kartu putih bersih 28px.
 * Tiap tujuan bisa diubah (GoalEditor mode edit → PATCH) atau dihapus
 * (DELETE /api/goal). Tombol "Tambah tujuan" membuka GoalEditor mode tambah (POST).
 */
export default function GoalsListCard({ goals }: GoalsListCardProps) {
  const router = useRouter();
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  function handleSaved() {
    setEditing(null);
    setAdding(false);
    router.refresh();
  }

  async function handleDelete(id: string) {
    if (deletingId) return;
    const ok = window.confirm("Hapus tujuan ini? Tindakan ini tidak bisa dibatalkan.");
    if (!ok) return;

    setDeletingId(id);
    setDeleteError(null);
    try {
      const res = await fetch(`/api/goal?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      if (res.ok) {
        router.refresh();
        return;
      }
      let msg = "Gagal menghapus tujuan. Coba lagi sebentar.";
      try {
        const data = await res.json();
        if (data?.error) msg = data.error;
      } catch {
        /* body bukan JSON — pakai pesan default */
      }
      setDeleteError(msg);
    } catch {
      setDeleteError("Gagal terhubung ke server. Periksa koneksi Anda.");
    } finally {
      setDeletingId(null);
    }
  }

  const hasGoals = goals.length > 0;

  return (
    <section
      aria-label="Daftar tujuan"
      className="flex flex-col gap-5 rounded-[28px] bg-[var(--gallery-white)] p-6 shadow-none sm:p-7"
    >
      {/* Header panel */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold tracking-[-0.01em] text-[var(--ink)]">
            Tujuan keuangan
          </h2>
          <p className="mt-0.5 text-xs text-[var(--slate)]">
            {hasGoals ? `${goals.length} tujuan aktif` : "Belum ada tujuan"}
          </p>
        </div>

        {!adding && (
          <button
            type="button"
            onClick={() => {
              setAdding(true);
              setEditing(null);
            }}
            className="ui-primary-action shrink-0"
          >
            <Plus aria-hidden="true" className="h-4 w-4" />
            Tambah tujuan
          </button>
        )}
      </div>

      {/* Form tambah */}
      {adding && (
        <GoalEditor onSaved={handleSaved} onCancel={() => setAdding(false)} />
      )}

      {deleteError && (
        <div role="alert" className="ui-status-danger">
          <AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{deleteError}</span>
        </div>
      )}

      {/* Daftar tujuan */}
      {hasGoals ? (
        <ul className="flex flex-col gap-3">
          {goals.map((g) => {
            const isEditing = editing === g.id;
            const displayName =
              g.name && g.name.trim() !== "" ? g.name.trim() : "Tanpa nama";
            return (
              <li
                key={g.id}
                className="flex flex-col gap-4 rounded-[18px] bg-[var(--studio-mist)] px-4 py-3.5 sm:px-5 sm:py-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-[15px] font-semibold text-[var(--ink)]">
                      {displayName}
                    </h3>
                    <div className="mt-1 flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <span className="text-lg font-semibold tracking-[-0.015em] text-[var(--ink)] tabular-nums">
                        {formatRupiah(g.targetAmount)}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-[var(--slate)] tabular-nums">
                        <CalendarClock aria-hidden="true" className="h-3.5 w-3.5 shrink-0" />
                        {formatMonths(g.horizonMonths)}
                      </span>
                    </div>
                  </div>

                  {!isEditing && (
                    <div className="flex shrink-0 items-center gap-1">
                      <button
                        type="button"
                        onClick={() => {
                          setEditing(g.id);
                          setAdding(false);
                        }}
                        aria-label={`Ubah ${displayName}`}
                        title="Ubah"
                        className="ui-icon-action text-[var(--slate)] hover:bg-[var(--gallery-white)] hover:text-[var(--ink)]"
                      >
                        <Pencil aria-hidden="true" className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(g.id)}
                        disabled={deletingId === g.id}
                        aria-label={`Hapus ${displayName}`}
                        title="Hapus"
                        className="ui-icon-action text-[var(--slate)] hover:bg-[var(--gallery-white)] hover:text-[var(--danger-fg)] disabled:cursor-not-allowed disabled:opacity-60"
                      >
                        {deletingId === g.id ? (
                          <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 aria-hidden="true" className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  )}
                </div>

                {isEditing && (
                  <GoalEditor
                    goalId={g.id}
                    initialName={g.name}
                    initialTargetAmount={g.targetAmount}
                    initialHorizonMonths={g.horizonMonths}
                    surface="white"
                    onSaved={handleSaved}
                    onCancel={() => setEditing(null)}
                  />
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        !adding && (
          <div className="rounded-[18px] bg-[var(--studio-mist)] p-5">
            <p className="text-sm leading-relaxed text-[var(--slate)]">
              Tetapkan satu atau beberapa tujuan keuangan (mis. &ldquo;Dana
              Darurat&rdquo;, &ldquo;Beli Rumah&rdquo;). Tiap tujuan punya target
              dana dan jangka waktunya sendiri, lalu dipakai untuk perencanaan
              investasi dan anggaran — Anda bisa memilih satu, beberapa, atau
              semuanya.
            </p>
          </div>
        )
      )}
    </section>
  );
}
