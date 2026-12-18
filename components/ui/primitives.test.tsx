import { render, screen } from "@testing-library/react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { describe, expect, it, vi } from "vitest";
import PageShell from "@/components/ui/PageShell";
import PageHeader from "@/components/ui/PageHeader";
import SectionSurface from "@/components/ui/SectionSurface";
import StatusNotice from "@/components/ui/StatusNotice";
import WorkspaceShell from "@/components/ui/WorkspaceShell";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
  }),
}));

describe("primitive UI bersama", () => {
  it("merender PageShell sesuai varian lebar dan tone", () => {
    const { container } = render(
      <PageShell width="wide" tone="mist" className="uji-shell">
        <p>Konten utama</p>
      </PageShell>,
    );

    expect(screen.getByText("Konten utama")).toBeInTheDocument();
    expect(container.firstElementChild).toHaveClass("bg-[var(--studio-mist)]");
    expect(container.querySelector(".max-w-\\[1120px\\]")).toHaveClass("uji-shell");
  });

  it("merender PageHeader dengan eyebrow, heading, deskripsi, dan aksi", () => {
    render(
      <PageHeader
        eyebrow="Tabungin"
        title="Judul Halaman"
        description="Penjelasan singkat halaman."
        size="hero"
        align="center"
        actions={<button type="button">Mulai</button>}
      />,
    );

    expect(screen.getByText("Tabungin")).toBeInTheDocument();
    const heading = screen.getByRole("heading", { level: 1, name: "Judul Halaman" });
    expect(heading).toHaveClass("ui-hero-title");
    expect(screen.getByText("Penjelasan singkat halaman.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mulai" })).toBeInTheDocument();
  });

  it("merender SectionSurface dengan radius 28px, tanpa shadow, dan hairline opsional", () => {
    render(
      <SectionSurface tone="white" bordered ariaLabel="Ringkasan uji">
        <p>Isi kartu</p>
      </SectionSurface>,
    );

    const section = screen.getByRole("region", { name: "Ringkasan uji" });
    expect(section).toHaveClass("rounded-[28px]", "shadow-none", "border");
    expect(screen.getByText("Isi kartu")).toBeInTheDocument();
  });

  it("merender StatusNotice dengan ikon, judul, role, dan aria-live sesuai tone", () => {
    const { rerender } = render(
      <StatusNotice
        tone="success"
        title="Tersimpan"
        live="polite"
        icon={<CheckCircle2 data-testid="ikon-status" />}
      >
        Profil berhasil diperbarui.
      </StatusNotice>,
    );

    const statusBox = screen.getByRole("status");
    expect(statusBox).toHaveAttribute("aria-live", "polite");
    expect(statusBox).toHaveClass("ui-status-success");
    expect(screen.getByText("Tersimpan")).toBeInTheDocument();
    expect(screen.getByText("Profil berhasil diperbarui.")).toBeInTheDocument();

    rerender(
      <StatusNotice
        tone="danger"
        live="assertive"
        icon={<AlertCircle data-testid="ikon-error" />}
      >
        Terjadi kesalahan input.
      </StatusNotice>,
    );

    const alertBox = screen.getByRole("alert");
    expect(alertBox).toHaveAttribute("aria-live", "assertive");
    expect(alertBox).toHaveClass("ui-status-danger");
  });

  it("merender WorkspaceShell dengan sidebar aktif, strip mobile, dan kontrol akun", () => {
    render(
      <WorkspaceShell
        activePath="/investment"
        pro={true}
        admin={true}
        title="Perencanaan Investasi"
        description="Deskripsi uji ruang kerja."
      >
        <div>Konten ruang kerja</div>
      </WorkspaceShell>,
    );

    expect(
      screen.getByRole("heading", { level: 1, name: "Perencanaan Investasi" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Deskripsi uji ruang kerja.")).toBeInTheDocument();
    expect(screen.getByText("Konten ruang kerja")).toBeInTheDocument();
    expect(screen.getAllByText("Pro").length).toBeGreaterThanOrEqual(1);
    expect(screen.getByRole("link", { name: "Analitik Funnel" })).toBeInTheDocument();

    const activeLinks = screen.getAllByRole("link", { current: "page" });
    expect(activeLinks.length).toBe(2);
    for (const link of activeLinks) {
      expect(link).toHaveAttribute("href", "/investment");
    }
  });

  it("menyembunyikan kontrol akun di WorkspaceShell saat showAccountControls=false", () => {
    render(
      <WorkspaceShell
        activePath="/consultants"
        showAccountControls={false}
        title="Konsultan Keuangan"
      >
        <div>Daftar konsultan</div>
      </WorkspaceShell>,
    );

    expect(screen.queryByRole("button", { name: /Keluar/i })).toBeNull();
    expect(screen.queryByText(/Upgrade/i)).toBeNull();
  });
});
