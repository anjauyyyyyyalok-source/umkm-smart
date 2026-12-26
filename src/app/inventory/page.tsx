"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { formatDateTimeID, formatRupiah } from "@/lib/format";

interface InvProduct {
  id: string;
  sku: string;
  name: string;
  stock: number;
  minStock: number;
  unit: string;
  costPrice: string;
}

interface Movement {
  id: string;
  type: string;
  quantity: number;
  balanceAfter: number;
  note: string | null;
  createdAt: string;
  product: { name: string; sku: string; unit: string };
}

export default function InventoryPage() {
  const [summary, setSummary] = useState({ totalInventoryValue: 0, lowStockCount: 0, totalSku: 0 });
  const [products, setProducts] = useState<InvProduct[]>([]);
  const [movements, setMovements] = useState<Movement[]>([]);
  const [adjust, setAdjust] = useState({ productId: "", type: "IN", quantity: "1", note: "" });
  const [msg, setMsg] = useState("");

  const load = async () => {
    const res = await fetch("/api/inventory");
    if (res.status === 401) {
      window.location.href = "/login";
      return;
    }
    const json = await res.json();
    setSummary(json.summary || { totalInventoryValue: 0, lowStockCount: 0, totalSku: 0 });
    setProducts(json.products || []);
    setMovements(json.movements || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdjust = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/inventory/adjust", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(adjust),
    });
    const json = await res.json();
    if (!res.ok) {
      setMsg(json.error || "Gagal menyesuaikan stok.");
      return;
    }
    setAdjust({ productId: "", type: "IN", quantity: "1", note: "" });
    setMsg("Stok berhasil diperbarui!");
    load();
  };

  return (
    <AppShell
      title="Inventaris & Stok"
      subtitle="Pantau nilai persediaan, stok masuk/keluar, dan riwayat pergerakan barang"
    >
      <div className="grid gap-4 sm:grid-cols-3">
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Total Nilai Persediaan</p>
          <p className="mt-1 text-xl font-bold text-ink-primary dark:text-white">
            {formatRupiah(summary.totalInventoryValue)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Jumlah SKU Aktif</p>
          <p className="mt-1 text-xl font-bold text-ink-primary dark:text-white">
            {summary.totalSku}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Stok Menipis</p>
          <p className="mt-1 text-xl font-bold text-[#F06B78]">{summary.lowStockCount} SKU</p>
        </div>
      </div>

      <form onSubmit={handleAdjust} className="card mt-5 p-5">
        <h2 className="mb-3 text-sm font-bold">Penyesuaian Stok Masuk / Keluar</h2>
        {msg && <p className="mb-3 text-xs font-medium text-[#647CFF]">{msg}</p>}
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            required
            value={adjust.productId}
            onChange={(e) => setAdjust({ ...adjust, productId: e.target.value })}
            className="input-field"
          >
            <option value="">Pilih Produk...</option>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} (stok: {p.stock})
              </option>
            ))}
          </select>
          <select
            value={adjust.type}
            onChange={(e) => setAdjust({ ...adjust, type: e.target.value })}
            className="input-field"
          >
            <option value="IN">Stok Masuk (+)</option>
            <option value="OUT">Stok Keluar (-)</option>
            <option value="ADJUSTMENT">Stok Opname (Set)</option>
            <option value="RETURN">Retur Barang (+)</option>
          </select>
          <input
            type="number"
            min={1}
            required
            value={adjust.quantity}
            onChange={(e) => setAdjust({ ...adjust, quantity: e.target.value })}
            placeholder="Jumlah"
            className="input-field"
          />
          <button type="submit" className="btn-primary text-xs">
            Simpan Pergerakan
          </button>
        </div>
        <input
          placeholder="Catatan (mis. restock supplier / barang rusak)"
          value={adjust.note}
          onChange={(e) => setAdjust({ ...adjust, note: e.target.value })}
          className="input-field mt-3"
        />
      </form>

      <div className="card mt-5 overflow-hidden">
        <div className="border-b border-slate-200 px-5 py-3.5 text-sm font-bold dark:border-slate-800">
          Riwayat Pergerakan Stok
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-ink-secondary dark:text-slate-400 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-2.5">Waktu</th>
                <th className="px-4 py-2.5">Produk</th>
                <th className="px-4 py-2.5">Jenis</th>
                <th className="px-4 py-2.5">Perubahan</th>
                <th className="px-4 py-2.5">Sisa</th>
                <th className="px-4 py-2.5">Catatan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/50 dark:divide-white/10">
              {movements.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-secondary dark:text-slate-400">
                    Belum ada riwayat pergerakan stok.
                  </td>
                </tr>
              ) : (
                movements.map((m) => (
                  <tr key={m.id}>
                    <td className="px-4 py-2.5 whitespace-nowrap">{formatDateTimeID(m.createdAt)}</td>
                    <td className="px-4 py-2.5 font-medium">{m.product.name}</td>
                    <td className="px-4 py-2.5">{m.type}</td>
                    <td
                      className={`px-4 py-2.5 font-bold ${
                        m.quantity >= 0 ? "text-[#27B985]" : "text-[#F06B78]"
                      }`}
                    >
                      {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                    </td>
                    <td className="px-4 py-2.5">{m.balanceAfter}</td>
                    <td className="px-4 py-2.5 text-ink-secondary dark:text-slate-400">{m.note || "-"}</td>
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
