import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { PwaRegister } from "@/components/PwaRegister";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "UMKM SMART — Digital Business Management",
  description:
    "Platform digital terintegrasi untuk kasir (POS), inventaris, pesanan, pelanggan, dan laporan keuangan UMKM Indonesia.",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  themeColor: "#059669",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" suppressHydrationWarning>
      <body className={inter.className}>
        <PwaRegister />
        {children}
      </body>
    </html>
  );
}
