import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import ChatDrawer from "@/components/ChatDrawer";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Tabungin",
  description: "Asisten perencana keuangan pribadi berbasis AI (PoC)",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body>
        {children}
        {/* Chatbot pelengkap tersedia di semua halaman: pill pemicu di sudut
            kanan bawah (z-30) agar tidak menabrak local nav bar maupun header
            halaman; memicu panel geser (z-50) dengan backdrop (z-40). */}
        <ChatDrawer triggerClassName="fixed bottom-5 right-5 z-30" />
      </body>
    </html>
  );
}
