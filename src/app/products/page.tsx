"use client";

import { useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { calculateMarginPercent, formatRupiah } from "@/lib/format";

interface Product {
  id: string;
  sku: string;
  name: string;
  costPrice: string;
  sellPrice: string;
  stock: number;
  minStock: number;
  unit: string;
  category?: { name: string } | null;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    sku: "",
    name: "",
    costPrice: "",
    sellPrice: "",
    stock: "0",
    minStock: "5",
    unit: "pcs",
    barcode: "",
  });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/products");
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const json = await res.json();
      setProducts(json.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    const res = await fetch("/api/products", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const json = await res.json();
    if (!res.ok) {
      setError(json.error || "Gagal menyimpan produk.");
      return;
    }
    setShowForm(false);
    setForm({
      sku: "",
      name: "",
      costPrice: "",
      sellPrice: "",
      stock: "0",
      minStock: "5",
      unit: "pcs",
      barcode: "",
    });
    load();
  };

  const handleDelete = async (id: string, name: string) => {
    if (!confirm(`Hapus produk "${name}"? Riwayat transaksi lama tetap aman.`)) return;
    await fetch(`/api/products/${id}`, { method: "DELETE" });
    load();
  };

  return (
    <AppShell
      title="Manajemen Produk"
      subtitle="Atur SKU, harga modal, harga jual, margin keuntungan otomatis, dan batas stok minimum"
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-ink-secondary dark:text-slate-400">{products.length} produk terdaftar</p>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Tambah Produk
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-5 p-5">
          <h2 className="mb-4 text-sm font-bold">Produk Baru</h2>
          {error && (
            <div className="mb-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {error}
            </div>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <input
              required
              placeholder="SKU / Kode (mis. PRD-001)"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value })}
              className="input-field"
            />
            <input
              required
              placeholder="Nama Produk"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field sm:col-span-2"
            />
            <input
              placeholder="Barcode (opsional)"
              value={form.barcode}
              onChange={(e) => setForm({ ...form, barcode: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              required
              min={0}
              placeholder="Harga Modal (Rp)"
              value={form.costPrice}
              onChange={(e) => setForm({ ...form, costPrice: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              required
              min={0}
              placeholder="Harga Jual (Rp)"
              value={form.sellPrice}
              onChange={(e) => setForm({ ...form, sellPrice: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              min={0}
              placeholder="Stok Awal"
              value={form.stock}
              onChange={(e) => setForm({ ...form, stock: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Satuan (pcs/kg/buket)"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-xs">
              Batal
            </button>
            <button type="submit" className="btn-primary text-xs">
              Simpan Produk
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-ink-secondary dark:text-slate-400 dark:border-slate-800 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-3 font-semibold">Produk</th>
                <th className="px-4 py-3 font-semibold">Modal</th>
                <th className="px-4 py-3 font-semibold">Harga Jual</th>
                <th className="px-4 py-3 font-semibold">Margin</th>
                <th className="px-4 py-3 font-semibold">Stok</th>
                <th className="px-4 py-3 text-right font-semibold">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/50 dark:divide-white/10">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-secondary dark:text-slate-400">
                    Memuat data produk...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-secondary dark:text-slate-400">
                    Belum ada produk. Klik &ldquo;Tambah Produk&rdquo; untuk memulai.
                  </td>
                </tr>
              ) : (
                products.map((p) => {
                  const margin = calculateMarginPercent(Number(p.costPrice), Number(p.sellPrice));
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-primary dark:text-white">{p.name}</p>
                        <p className="text-[11px] text-slate-400">SKU: {p.sku}</p>
                      </td>
                      <td className="px-4 py-3">{formatRupiah(p.costPrice)}</td>
                      <td className="px-4 py-3 font-semibold text-[#647CFF]">
                        {formatRupiah(p.sellPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <span className="rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                          {margin}%
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`rounded-md px-2 py-0.5 font-semibold ${
                            p.stock <= p.minStock
                              ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                              : "bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {p.stock} {p.unit}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          onClick={() => handleDelete(p.id, p.name)}
                          className="text-[#F06B78] hover:text-rose-700"
                        >
                          <Trash2 className="inline h-4 w-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </AppShell>
  );
}
