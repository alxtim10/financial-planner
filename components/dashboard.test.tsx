import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import EmergencyFundCard from "@/components/profile/EmergencyFundCard";
import GoalsListCard from "@/components/goal/GoalsListCard";
import HomeChatBar from "@/components/HomeChatBar";
import { OPEN_CHAT_EVENT, type OpenChatDetail } from "@/lib/chat/openChat";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
    back: vi.fn(),
  }),
}));

describe("komponen dashboard Tabungin", () => {
  it("merender EmergencyFundCard dengan nominal Rupiah, tier semantik, dan surface putih", () => {
    render(
      <EmergencyFundCard
        currentSavings={30_000_000}
        expense={5_000_000}
        surface="white"
      />,
    );

    const section = screen.getByRole("region", { name: "Kesiapan dana darurat" });
    expect(section).toHaveClass("bg-[var(--gallery-white)]", "rounded-[28px]");
    expect(screen.getByRole("heading", { name: "6 bulan" })).toBeInTheDocument();
    expect(screen.getByText("Memadai")).toBeInTheDocument();
    expect(screen.getAllByText("Rp 30.000.000")).toHaveLength(2);
    expect(screen.getByText("Rp 5.000.000")).toBeInTheDocument();
  });

  it("merender GoalsListCard untuk daftar tujuan dan membuka form tambah", async () => {
    const user = userEvent.setup();
    render(
      <GoalsListCard
        goals={[
          {
            id: "g-1",
            name: "Dana Rumah",
            targetAmount: 150_000_000,
            horizonMonths: 36,
          },
        ]}
      />,
    );

    expect(
      screen.getByRole("heading", { name: "Tujuan keuangan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("1 tujuan aktif")).toBeInTheDocument();
    expect(screen.getByText("Dana Rumah")).toBeInTheDocument();
    expect(screen.getByText("Rp 150.000.000")).toBeInTheDocument();
    expect(screen.getByText("36 bulan (3 tahun)")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Ubah Dana Rumah" }),
    ).toHaveAccessibleName("Ubah Dana Rumah");
    expect(
      screen.getByRole("button", { name: "Hapus Dana Rumah" }),
    ).toHaveAccessibleName("Hapus Dana Rumah");

    await user.click(screen.getByRole("button", { name: "Tambah tujuan" }));
    expect(screen.getByLabelText(/Target dana/i)).toBeInTheDocument();
  });

  it("merender empty state GoalsListCard saat belum ada tujuan", () => {
    render(<GoalsListCard goals={[]} />);

    expect(
      screen.getByRole("heading", { name: "Tujuan keuangan" }),
    ).toBeInTheDocument();
    expect(screen.getByText("Belum ada tujuan")).toBeInTheDocument();
    expect(
      screen.getByText(/Tetapkan satu atau beberapa tujuan keuangan/i),
    ).toBeInTheDocument();
  });

  it("memancarkan event open-chat saat HomeChatBar dikirim lewat keyboard", async () => {
    const user = userEvent.setup();
    const received: OpenChatDetail[] = [];
    const listener = (event: Event) => {
      received.push((event as CustomEvent<OpenChatDetail>).detail);
    };
    window.addEventListener(OPEN_CHAT_EVENT, listener);

    try {
      render(<HomeChatBar />);

      const input = screen.getByLabelText("Tulis pertanyaan untuk asisten AI");
      expect(input).toHaveClass("focus-visible:outline-none");
      await user.click(input);
      await user.type(input, "Berapa dana darurat ideal?{Enter}");

      expect(received).toHaveLength(1);
      expect(received[0]?.prompt).toBe("Berapa dana darurat ideal?");
    } finally {
      window.removeEventListener(OPEN_CHAT_EVENT, listener);
    }
  });
});
