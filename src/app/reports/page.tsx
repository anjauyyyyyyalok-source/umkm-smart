"use client";

import { useEffect, useState } from "react";
import { Download, Printer } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatDateID, formatRupiah } from "@/lib/format";

interface ReportData {
  summary: {
    totalTransaksi: number;
    omzet: number;
    hpp: number;
    labaKotor: number;
    totalBiaya: number;
    labaBersih: number;
  };
  transactions: {
    id: string;
    invoiceNo: string;
    transactedAt: string;
    paymentMethod: string;
    totalAmount: string;
    grossProfit: string;
    customer?: { name: string } | null;
  }[];
  topProducts: { name: string; qty: number; revenue: number }[];
}

export default function ReportsPage() {
  const [period, setPeriod] = useState("monthly");
  const [data, setData] = useState<ReportData | null>(null);

  useEffect(() => {
    fetch(`/api/reports?period=${period}`)
      .then((res) => {
        if (res.status === 401) {
          window.location.href = "/login";
          return null;
        }
        return res.json();
      })
      .then((json) => json && setData(json));
  }, [period]);

  return (
    <AppShell
      title="Laporan Bisnis"
      subtitle="Laporan penjualan, keuntungan aktual, produk terlaris, dan export CSV/Excel atau PDF"
    >
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex rounded-xl border border-white/60 bg-white/45 backdrop-blur-xl p-1 dark:border-slate-800 dark:bg-slate-900">
          {[
            { id: "daily", label: "Harian" },
            { id: "weekly", label: "Mingguan" },
            { id: "monthly", label: "Bulanan" },
            { id: "yearly", label: "Tahunan" },
          ].map((t) => (
            <button
              key={t.id}
              onClick={() => setPeriod(t.id)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                period === t.id ? "bg-[#647CFF] text-white shadow-glow" : "text-slate-600 dark:text-slate-400"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <a href={`/api/reports?period=${period}&format=csv`} className="btn-secondary text-xs">
            <Download className="h-3.5 w-3.5" /> Export Excel / CSV
          </a>
          <button onClick={() => window.print()} className="btn-primary text-xs">
            <Printer className="h-3.5 w-3.5" /> Cetak PDF
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-6">
        {[
          { label: "Transaksi", val: String(data?.summary.totalTransaksi ?? 0) },
          { label: "Omzet", val: formatRupiah(data?.summary.omzet) },
          { label: "HPP", val: formatRupiah(data?.summary.hpp) },
          { label: "Laba Kotor", val: formatRupiah(data?.summary.labaKotor) },
          { label: "Biaya", val: formatRupiah(data?.summary.totalBiaya) },
          { label: "Laba Bersih", val: formatRupiah(data?.summary.labaBersih) },
        ].map((k) => (
          <div key={k.label} className="card p-4">
            <p className="text-[11px] text-ink-secondary dark:text-slate-400">{k.label}</p>
            <p className="mt-1 text-sm font-bold text-ink-primary dark:text-white">{k.val}</p>
          </div>
        ))}
      </div>

      <div className="card mt-5 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5 text-sm font-bold dark:border-slate-800">
          Rincian Transaksi ({period})
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-ink-secondary dark:text-slate-400 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-2.5">No Invoice</th>
                <th className="px-4 py-2.5">Tanggal</th>
                <th className="px-4 py-2.5">Pelanggan</th>
                <th className="px-4 py-2.5">Metode</th>
                <th className="px-4 py-2.5">Total</th>
                <th className="px-4 py-2.5">Laba Kotor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/50 dark:divide-white/10">
              {!data || data.transactions.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-secondary dark:text-slate-400">
                    Belum ada transaksi pada periode ini.
                  </td>
                </tr>
              ) : (
                data.transactions.map((t) => (
                  <tr key={t.id}>
                    <td className="px-4 py-2.5 font-semibold">{t.invoiceNo}</td>
                    <td className="px-4 py-2.5">{formatDateID(t.transactedAt)}</td>
                    <td className="px-4 py-2.5">{t.customer?.name || "Umum"}</td>
                    <td className="px-4 py-2.5">{t.paymentMethod}</td>
                    <td className="px-4 py-2.5 font-semibold">{formatRupiah(t.totalAmount)}</td>
                    <td className="px-4 py-2.5 font-semibold text-[#27B985]">
                      {formatRupiah(t.grossProfit)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
