import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
} from "lucide-react";
import { AmbientBackdrop } from "@/components/GlassUI";

export default function HomePage() {
  return (
    <div className="relative min-h-screen overflow-hidden px-4 py-6 md:px-8">
      <AmbientBackdrop />

      <header className="glass-surface mx-auto flex max-w-6xl items-center justify-between px-5 py-3.5">
        <div className="relative z-10 flex items-center gap-3">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-glow"
            style={{ background: "linear-gradient(135deg, #647CFF 0%, #98A9FF 100%)" }}
          >
            <Store className="h-5 w-5" />
          </div>
          <div>
            <p className="text-sm font-bold tracking-tight text-ink-primary dark:text-white">
              UMKM SMART
            </p>
            <p className="text-[11px] text-ink-secondary dark:text-slate-400">
              Liquid Glass Edition
            </p>
          </div>
        </div>
        <div className="relative z-10 flex items-center gap-2.5">
          <Link href="/login" className="btn-secondary py-2 text-xs">
            Masuk
          </Link>
          <Link href="/register" className="btn-primary py-2 text-xs">
            Daftar Gratis
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl py-16 md:py-24">
        <div className="mx-auto max-w-3xl text-center">
          <span className="glass-pill inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-[#647CFF] dark:text-[#A8B8FF]">
            <Sparkles className="h-3.5 w-3.5" />
            Platform SaaS Generasi Baru untuk UMKM Indonesia
          </span>
          <h1 className="mt-6 text-4xl font-extrabold tracking-tight text-ink-primary dark:text-white md:text-6xl">
            Kelola Bisnis Lebih{" "}
            <span className="bg-gradient-to-r from-[#647CFF] to-[#9E7BFF] bg-clip-text text-transparent">
              Elegan &amp; Cerdas
            </span>
          </h1>
          <p className="mt-5 text-base leading-relaxed text-ink-secondary dark:text-slate-300 md:text-lg">
            Satukan kasir (POS), stok barang, pesanan custom, CRM pelanggan, dan laporan keuangan berbasis HPP aktual dalam antarmuka Liquid Glass yang ringan, cepat, dan nyaman di HP maupun desktop.
          </p>
          <div className="mt-9 flex flex-wrap justify-center gap-3">
            <Link href="/register" className="btn-primary px-7 py-3.5 text-sm">
              Mulai Kelola Bisnis <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/login" className="btn-secondary px-7 py-3.5 text-sm">
              Masuk ke Dashboard
            </Link>
          </div>
        </div>

        <div className="mt-16 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              icon: ShoppingCart,
              title: "Kasir (POS) Cepat",
              desc: "Barcode, keranjang, diskon, voucher, tunai/QRIS/DP, dan cetak struk PDF.",
              accent: "#647CFF",
            },
            {
              icon: BarChart3,
              title: "Laba Bersih Akurat",
              desc: "Hitung otomatis dari HPP modal barang dan biaya operasional nyata.",
              accent: "#27B985",
            },
            {
              icon: Smartphone,
              title: "Offline PWA Siap Pakai",
              desc: "Pasang di Android/desktop & sinkronisasi otomatis tanpa transaksi ganda.",
              accent: "#F4B740",
            },
            {
              icon: ShieldCheck,
              title: "Multi-Bisnis & RBAC",
              desc: "Isolasi data antar toko dengan akses Owner, Admin, Kasir, dan Staff.",
              accent: "#F06B78",
            },
          ].map((f) => {
            const Icon = f.icon;
            return (
              <div key={f.title} className="glass-surface glass-hover p-6">
                <div
                  className="relative z-10 flex h-11 w-11 items-center justify-center rounded-2xl border border-white/70 dark:border-white/15"
                  style={{ backgroundColor: `${f.accent}1E`, color: f.accent }}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="relative z-10 mt-4 text-sm font-bold text-ink-primary dark:text-white">
                  {f.title}
                </h2>
                <p className="relative z-10 mt-1.5 text-xs leading-relaxed text-ink-secondary dark:text-slate-400">
                  {f.desc}
                </p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
