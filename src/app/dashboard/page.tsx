"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  ClipboardList,
  Receipt,
  ShoppingBag,
  TrendingUp,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/components/AppShell";
import { GlassStatCard } from "@/components/GlassUI";
import { formatDateID, formatRupiah, ORDER_STATUS_LABELS } from "@/lib/format";

interface DashboardData {
  summary: {
    omzetHariIni: number;
    labaKotorHariIni: number;
    labaBersih: number;
    jumlahTransaksiHariIni: number;
    pesananBelumSelesai: number;
    totalPemasukan: number;
    totalPengeluaran: number;
    stokMenipisCount: number;
  };
  chart: { label: string; omzet: number; laba: number }[];
  topProducts: { productId: string; name: string; qty: number; revenue: number }[];
  lowStock: { id: string; name: string; sku: string; stock: number; minStock: number; unit: string }[];
}

interface RecentTxn {
  id: string;
  invoiceNo: string;
  totalAmount: string;
  paymentMethod: string;
  transactedAt: string;
  customer?: { name: string } | null;
}

interface RecentOrder {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: string;
  deadline: string | null;
  items: { itemName: string }[];
}

export default function DashboardPage() {
  const [range, setRange] = useState<"daily" | "weekly" | "monthly">("weekly");
  const [data, setData] = useState<DashboardData | null>(null);
  const [recentTxns, setRecentTxns] = useState<RecentTxn[]>([]);
  const [recentOrders, setRecentOrders] = useState<RecentOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    Promise.all([
      fetch(`/api/dashboard?range=${range}`),
      fetch("/api/transactions?limit=5"),
      fetch("/api/orders"),
    ])
      .then(async ([dRes, tRes, oRes]) => {
        if (dRes.status === 401) {
          window.location.href = "/login";
          return;
        }
        if (!dRes.ok) throw new Error("Gagal memuat data dashboard");
        const dJson = await dRes.json();
        setData(dJson);
        if (tRes.ok) {
          const tJson = await tRes.json();
          setRecentTxns(tJson.data || []);
        }
        if (oRes.ok) {
          const oJson = await oRes.json();
          setRecentOrders((oJson.data || []).slice(0, 5));
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [range]);

  const s = data?.summary;
  const sparkOmzet = data?.chart?.map((c) => c.omzet) ?? [];
  const sparkLaba = data?.chart?.map((c) => c.laba) ?? [];

  const totalFlow = (s?.totalPemasukan ?? 0) + (s?.totalPengeluaran ?? 0) || 1;
  const incomePct = Math.round(((s?.totalPemasukan ?? 0) / totalFlow) * 100);

  return (
    <AppShell
      title="Dashboard"
      subtitle="Ringkasan performa bisnis, omzet, keuntungan aktual, dan antrian operasional"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="glass-pill inline-flex rounded-2xl p-1">
          {[
            { id: "daily", label: "Harian" },
            { id: "weekly", label: "Mingguan" },
            { id: "monthly", label: "Bulanan" },
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setRange(tab.id as "daily" | "weekly" | "monthly")}
              className={`rounded-xl px-4 py-1.5 text-xs font-semibold transition-all duration-200 ${
                range === tab.id
                  ? "bg-white text-[#647CFF] shadow-sm dark:bg-[#647CFF] dark:text-white"
                  : "text-ink-secondary hover:text-ink-primary dark:text-slate-400 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <Link href="/pos" className="btn-primary text-xs">
          + Transaksi Kasir Baru
        </Link>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-[#F06B78]/40 bg-[#F06B78]/15 p-3.5 text-xs font-medium text-[#c03949] dark:text-rose-200">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="glass-surface h-36 animate-pulse" />
          ))}
        </div>
      ) : (
        <>
          {/* Stat Cards with Sparklines */}
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <GlassStatCard
              label="Total Omzet Hari Ini"
              value={formatRupiah(s?.omzetHariIni)}
              subtext={`Pemasukan periode: ${formatRupiah(s?.totalPemasukan)}`}
              icon={ShoppingBag}
              accent="#647CFF"
              sparkValues={sparkOmzet}
            />
            <GlassStatCard
              label={`Keuntungan Bersih (${range})`}
              value={formatRupiah(s?.labaBersih)}
              subtext={`Laba kotor hari ini: ${formatRupiah(s?.labaKotorHariIni)}`}
              icon={TrendingUp}
              accent="#27B985"
              sparkValues={sparkLaba}
            />
            <GlassStatCard
              label="Total Transaksi Hari Ini"
              value={`${s?.jumlahTransaksiHariIni ?? 0}`}
              subtext="Tercatat otomatis di server"
              icon={Receipt}
              accent="#A8B8FF"
              href="/reports"
            />
            <GlassStatCard
              label="Pesanan Belum Selesai"
              value={`${s?.pesananBelumSelesai ?? 0}`}
              subtext={`${s?.stokMenipisCount ?? 0} SKU stok menipis`}
              icon={ClipboardList}
              accent="#F4B740"
              href="/orders"
            />
          </div>

          {/* Middle Section: Sales Chart + Income/Expense + Top Products */}
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <div className="glass-surface p-5 lg:col-span-2">
              <div className="relative z-10 mb-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-ink-primary dark:text-white">
                    Grafik Penjualan &amp; Laba Kotor
                  </h2>
                  <p className="text-[11px] text-ink-secondary dark:text-slate-400">
                    Perbandingan omzet kotor dan margin berdasarkan HPP aktual
                  </p>
                </div>
                <div className="flex items-center gap-3 text-xs font-medium">
                  <span className="inline-flex items-center gap-1 text-[#27B985]">
                    <ArrowUpRight className="h-3.5 w-3.5" />
                    {formatRupiah(s?.totalPemasukan)}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[#F06B78]">
                    <ArrowDownRight className="h-3.5 w-3.5" />
                    {formatRupiah(s?.totalPengeluaran)}
                  </span>
                </div>
              </div>

              {/* Mini Income vs Expense Bar */}
              <div className="relative z-10 mb-4 h-2.5 w-full overflow-hidden rounded-full bg-white/50 dark:bg-slate-800/70">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${incomePct}%`,
                    background: "linear-gradient(90deg, #27B985 0%, #647CFF 100%)",
                  }}
                />
              </div>

              <div className="relative z-10 h-60 w-full">
                {data?.chart && data.chart.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={data.chart}>
                      <CartesianGrid strokeDasharray="3 3" stroke="rgba(113,128,155,0.2)" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#71809B" }} />
                      <YAxis tick={{ fontSize: 11, fill: "#71809B" }} />
                      <Tooltip
                        formatter={(val: number) => formatRupiah(val)}
                        contentStyle={{
                          borderRadius: 16,
                          border: "1px solid rgba(255,255,255,0.7)",
                          background: "rgba(255,255,255,0.85)",
                          backdropFilter: "blur(12px)",
                        }}
                      />
                      <Bar dataKey="omzet" name="Omzet" fill="#647CFF" radius={[8, 8, 0, 0]} />
                      <Bar dataKey="laba" name="Laba Kotor" fill="#27B985" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-[#A8B8FF]/50 text-xs text-ink-secondary dark:text-slate-400">
                    Belum ada transaksi pada periode ini. Mulai catat lewat menu Kasir (POS).
                  </div>
                )}
              </div>
            </div>

            <div className="glass-surface p-5">
              <div className="relative z-10 mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink-primary dark:text-white">
                  Produk Terlaris
                </h2>
                <Link href="/products" className="text-[11px] font-semibold text-[#647CFF] hover:underline">
                  Lihat semua
                </Link>
              </div>
              {data?.topProducts && data.topProducts.length > 0 ? (
                <ul className="relative z-10 space-y-3">
                  {data.topProducts.map((item, idx) => (
                    <li
                      key={item.productId}
                      className="flex items-center justify-between gap-2 rounded-2xl bg-white/40 px-3 py-2.5 dark:bg-white/5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-ink-primary dark:text-white">
                          {idx + 1}. {item.name}
                        </p>
                        <p className="text-[11px] text-ink-secondary dark:text-slate-400">
                          {item.qty} terjual
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-bold text-[#647CFF] dark:text-[#A8B8FF]">
                        {formatRupiah(item.revenue)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="relative z-10 py-10 text-center text-xs text-ink-secondary dark:text-slate-400">
                  Belum ada data penjualan produk.
                </p>
              )}
            </div>
          </div>

          {/* Bottom Section: Recent Transactions, Recent Orders, Low Stock */}
          <div className="mt-5 grid gap-5 lg:grid-cols-3">
            <div className="glass-surface p-5">
              <div className="relative z-10 mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink-primary dark:text-white">
                  Transaksi Terbaru
                </h2>
                <Link href="/reports" className="text-[11px] font-semibold text-[#647CFF] hover:underline">
                  Laporan
                </Link>
              </div>
              {recentTxns.length === 0 ? (
                <p className="relative z-10 py-6 text-center text-xs text-ink-secondary">
                  Belum ada transaksi.
                </p>
              ) : (
                <ul className="relative z-10 space-y-2.5 text-xs">
                  {recentTxns.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between rounded-2xl bg-white/40 px-3 py-2 dark:bg-white/5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">{t.invoiceNo}</p>
                        <p className="text-[10px] text-ink-secondary">
                          {t.customer?.name || "Umum"} · {formatDateID(t.transactedAt)}
                        </p>
                      </div>
                      <span className="font-bold text-[#27B985]">
                        {formatRupiah(t.totalAmount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="glass-surface p-5">
              <div className="relative z-10 mb-3 flex items-center justify-between">
                <h2 className="text-sm font-bold text-ink-primary dark:text-white">
                  Pesanan Terbaru
                </h2>
                <Link href="/orders" className="text-[11px] font-semibold text-[#647CFF] hover:underline">
                  Kelola
                </Link>
              </div>
              {recentOrders.length === 0 ? (
                <p className="relative z-10 py-6 text-center text-xs text-ink-secondary">
                  Belum ada pesanan masuk.
                </p>
              ) : (
                <ul className="relative z-10 space-y-2.5 text-xs">
                  {recentOrders.map((o) => (
                    <li
                      key={o.id}
                      className="flex items-center justify-between rounded-2xl bg-white/40 px-3 py-2 dark:bg-white/5"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold">
                          {o.orderNo} · {o.items[0]?.itemName || "Custom"}
                        </p>
                        <p className="text-[10px] text-ink-secondary">
                          {ORDER_STATUS_LABELS[o.status] || o.status}
                        </p>
                      </div>
                      <span className="font-bold text-ink-primary dark:text-white">
                        {formatRupiah(o.totalAmount)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="glass-surface p-5">
              <div className="relative z-10 mb-3 flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#F06B78]">
                  <AlertTriangle className="h-4 w-4" />
                  Stok Hampir Habis
                </h2>
                <Link href="/inventory" className="text-[11px] font-semibold text-[#647CFF] hover:underline">
                  Inventaris
                </Link>
              </div>
              {!data?.lowStock || data.lowStock.length === 0 ? (
                <p className="relative z-10 py-6 text-center text-xs text-[#27B985]">
                  Semua stok produk aman!
                </p>
              ) : (
                <ul className="relative z-10 space-y-2.5 text-xs">
                  {data.lowStock.map((p) => (
                    <li
                      key={p.id}
                      className="flex items-center justify-between rounded-2xl bg-[#F06B78]/10 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-ink-primary dark:text-white">
                          {p.name}
                        </p>
                        <p className="text-[10px] text-ink-secondary">SKU: {p.sku}</p>
                      </div>
                      <span className="rounded-xl bg-[#F06B78] px-2 py-0.5 text-[11px] font-bold text-white">
                        {p.stock} {p.unit}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </AppShell>
  );
}
