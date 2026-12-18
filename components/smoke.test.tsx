import { useState } from "react";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import * as fc from "fast-check";
import { describe, expect, it } from "vitest";
import { formatThousands } from "@/lib/format/rupiahInput";

// Komponen contoh lokal untuk memastikan environment pengujian komponen berfungsi.
function PanelSmokeUji() {
  const [tersimpan, setTersimpan] = useState(false);

  return (
    <section aria-label="Ringkasan uji komponen">
      <p>Target tabungan: Rp {formatThousands("5000000")}</p>
      <button
        type="button"
        aria-label="Simpan target tabungan"
        onClick={() => setTersimpan(true)}
      >
        <span aria-hidden="true">+</span>
        Simpan
      </button>
      <div role="status" aria-live="polite">
        {tersimpan ? "Target berhasil disimpan." : "Belum disimpan."}
      </div>
    </section>
  );
}

describe("smoke test environment komponen UI", () => {
  it("merender komponen di jsdom dengan matcher jest-dom dan interaksi keyboard", async () => {
    const user = userEvent.setup();
    render(<PanelSmokeUji />);

    expect(screen.getByText("Target tabungan: Rp 5.000.000")).toBeInTheDocument();

    const tombolSimpan = screen.getByRole("button", {
      name: "Simpan target tabungan",
    });
    expect(tombolSimpan).toHaveAccessibleName("Simpan target tabungan");
    expect(screen.getByRole("status")).toHaveTextContent("Belum disimpan.");

    // Pastikan navigasi keyboard dapat memfokuskan tombol dan memicu aksi via Enter.
    await user.tab();
    expect(tombolSimpan).toHaveFocus();

    await user.keyboard("{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(
      "Target berhasil disimpan.",
    );
  });

  it("membersihkan DOM antartest melalui cleanup pada vitest.setup.ts", () => {
    expect(
      screen.queryByRole("button", { name: "Simpan target tabungan" }),
    ).toBeNull();
  });

  it("menjalankan properti dasar fast-check di project ui", () => {
    fc.assert(
      fc.property(fc.integer({ min: 0, max: 1_000_000_000 }), (angka) => {
        const terformat = formatThousands(String(angka));
        expect(terformat.length).toBeGreaterThan(0);
      }),
      { numRuns: 25 },
    );
  });
});
