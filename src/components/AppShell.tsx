"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  BarChart3,
  Bell,
  Boxes,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Package,
  Search,
  Settings,
  ShoppingCart,
  Store,
  User,
  Users,
  Wallet,
} from "lucide-react";
import { ThemeToggle } from "./ThemeToggle";
import { OfflineBanner } from "./OfflineBanner";
import { AmbientBackdrop } from "./GlassUI";

const NAV_ITEMS = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/pos", label: "Kasir (POS)", icon: ShoppingCart },
  { href: "/products", label: "Produk", icon: Package },
  { href: "/inventory", label: "Inventaris", icon: Boxes },
  { href: "/orders", label: "Pesanan", icon: ClipboardList },
  { href: "/customers", label: "Pelanggan", icon: Users },
  { href: "/finance", label: "Keuangan", icon: Wallet },
  { href: "/reports", label: "Laporan", icon: BarChart3 },
  { href: "/marketing", label: "Marketing", icon: Megaphone },
  { href: "/settings", label: "Pengaturan", icon: Settings },
];

const MOBILE_NAV = [
  NAV_ITEMS[0],
  NAV_ITEMS[1],
  NAV_ITEMS[2],
  NAV_ITEMS[4],
  NAV_ITEMS[6],
];

export function AppShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [userName, setUserName] = useState("Pemilik");
  const [businessName, setBusinessName] = useState("UMKM SMART");
  const [quickSearch, setQuickSearch] = useState("");

  useEffect(() => {
    fetch("/api/auth/me")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (json?.user?.name) setUserName(json.user.name);
        if (json?.business?.name) setBusinessName(json.business.name);
      })
      .catch(() => {});
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  };

  const handleQuickSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickSearch.trim()) return;
    router.push(`/products?q=${encodeURIComponent(quickSearch.trim())}`);
  };

  return (
    <div className="relative min-h-screen md:flex md:gap-4 md:p-4">
      <AmbientBackdrop />

      {/* Desktop Floating Liquid Glass Sidebar */}
      <aside className="no-print glass-surface sticky top-4 hidden h-[calc(100vh-2rem)] w-64 shrink-0 flex-col md:flex">
        <div className="relative z-10 flex h-16 items-center gap-3 border-b border-white/50 px-5 dark:border-white/10">
          <div
            className="flex h-10 w-10 items-center justify-center rounded-2xl text-white shadow-glow"
            style={{ background: "linear-gradient(135deg, #647CFF 0%, #98A9FF 100%)" }}
          >
            <Store className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <div className="truncate text-sm font-bold tracking-tight text-ink-primary dark:text-white">
              UMKM SMART
            </div>
            <div className="truncate text-[11px] text-ink-secondary dark:text-slate-400">
              {businessName}
            </div>
          </div>
        </div>

        <nav className="relative z-10 flex-1 space-y-1 overflow-y-auto p-3">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`group flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all duration-200 ${
                  active
                    ? "bg-white/75 text-[#647CFF] shadow-sm ring-1 ring-white/90 dark:bg-[#647CFF]/20 dark:text-[#A8B8FF] dark:ring-[#647CFF]/40"
                    : "text-ink-secondary hover:bg-white/45 hover:text-ink-primary dark:text-slate-400 dark:hover:bg-white/5 dark:hover:text-white"
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                    active ? "text-[#647CFF] dark:text-[#A8B8FF]" : ""
                  }`}
                />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="relative z-10 border-t border-white/50 p-3 dark:border-white/10">
          <button
            onClick={handleLogout}
            className="flex w-full items-center gap-3 rounded-2xl px-3.5 py-2.5 text-sm font-medium text-[#F06B78] transition hover:bg-[#F06B78]/10 active:scale-[0.98]"
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex min-w-0 flex-1 flex-col">
        <OfflineBanner />

        {/* Floating Liquid Glass Topbar */}
        <header className="no-print glass-surface sticky top-2 z-20 mx-3 mt-2 flex items-center justify-between gap-3 px-4 py-3 md:top-4 md:mx-0 md:mt-0 md:px-5">
          <div className="relative z-10 flex min-w-0 items-center gap-3">
            <div
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-white shadow-glow md:hidden"
              style={{ background: "linear-gradient(135deg, #647CFF 0%, #98A9FF 100%)" }}
            >
              <Store className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold tracking-tight text-ink-primary dark:text-white md:text-lg">
                {title}
              </h1>
              {subtitle && (
                <p className="hidden truncate text-xs text-ink-secondary dark:text-slate-400 sm:block">
                  {subtitle}
                </p>
              )}
            </div>
          </div>

          <div className="relative z-10 flex items-center gap-2">
            <form onSubmit={handleQuickSearch} className="relative hidden lg:block">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-ink-secondary" />
              <input
                value={quickSearch}
                onChange={(e) => setQuickSearch(e.target.value)}
                placeholder="Cari produk cepat..."
                className="input-field w-56 rounded-2xl py-2 pl-9 text-xs"
              />
            </form>

            <Link
              href="/orders"
              aria-label="Notifikasi pesanan"
              className="glass-pill relative inline-flex h-10 w-10 items-center justify-center rounded-2xl text-ink-primary transition hover:scale-105 active:scale-95 dark:text-slate-200"
            >
              <Bell className="h-4 w-4" />
              <span className="absolute right-2.5 top-2.5 h-2 w-2 rounded-full bg-[#647CFF] ring-2 ring-white dark:ring-slate-900" />
            </Link>

            <ThemeToggle />

            <Link
              href="/settings"
              className="glass-pill hidden items-center gap-2 rounded-2xl px-3 py-1.5 text-xs font-semibold text-ink-primary transition hover:bg-white/75 dark:text-slate-100 sm:inline-flex"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-xl bg-[#647CFF]/15 text-[#647CFF] dark:text-[#A8B8FF]">
                <User className="h-3.5 w-3.5" />
              </span>
              <span className="max-w-[100px] truncate">{userName}</span>
            </Link>
          </div>
        </header>

        <main className="animate-glass-in flex-1 px-3 py-4 pb-28 md:px-0 md:py-5 md:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Floating Liquid Glass Bottom Navigation */}
      <nav className="no-print glass-surface fixed bottom-3 left-3 right-3 z-30 flex items-center justify-around rounded-[1.5rem] px-2 py-2 md:hidden">
        {MOBILE_NAV.map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(item.href + "/");
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`relative z-10 flex flex-col items-center gap-1 rounded-2xl px-3 py-1.5 text-[10px] font-semibold transition-all duration-200 ${
                active
                  ? "bg-white/80 text-[#647CFF] shadow-glow dark:bg-[#647CFF]/25 dark:text-[#A8B8FF]"
                  : "text-ink-secondary dark:text-slate-400"
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
