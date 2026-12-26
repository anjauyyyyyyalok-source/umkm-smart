"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { formatDateID, formatRupiah } from "@/lib/format";

interface Entry {
  id: string;
  category: string;
  description: string;
  amount: string;
  incurredAt?: string;
  receivedAt?: string;
}

export default function FinancePage() {
  const [summary, setSummary] = useState({
    omzet: 0,
    hpp: 0,
    labaKotor: 0,
    pemasukanLain: 0,
    totalPengeluaran: 0,
    labaBersih: 0,
    arusKasBersih: 0,
    totalPiutang: 0,
    totalUtang: 0,
  });
  const [expenses, setExpenses] = useState<Entry[]>([]);
  const [incomes, setIncomes] = useState<Entry[]>([]);
  const [form, setForm] = useState({
    kind: "EXPENSE",
    category: "Operasional",
    description: "",
    amount: "",
  });

  const load = async () => {
    const res = await fetch("/api/finance?period=month");
    if (res.status === 401) {
      window.location.href = "/login";
      return;
    }
    const json = await res.json();
    if (json.summary) setSummary(json.summary);
    setExpenses(json.expenses || []);
    setIncomes(json.incomes || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/finance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, amount: Number(form.amount) }),
    });
    if (res.ok) {
      setForm({ kind: "EXPENSE", category: "Operasional", description: "", amount: "" });
      load();
    }
  };

  return (
    <AppShell
      title="Keuangan Bisnis"
      subtitle="Laba kotor & bersih dihitung dari HPP aktual dan biaya operasional yang tercatat"
    >
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Omzet Penjualan</p>
          <p className="mt-1 text-xl font-bold">{formatRupiah(summary.omzet)}</p>
          <p className="mt-1 text-[11px] text-slate-400">HPP: {formatRupiah(summary.hpp)}</p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Laba Kotor</p>
          <p className="mt-1 text-xl font-bold text-[#647CFF]">
            {formatRupiah(summary.labaKotor)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Total Pengeluaran</p>
          <p className="mt-1 text-xl font-bold text-[#F06B78]">
            {formatRupiah(summary.totalPengeluaran)}
          </p>
        </div>
        <div className="card p-5">
          <p className="text-xs text-ink-secondary dark:text-slate-400">Laba Bersih</p>
          <p className="mt-1 text-xl font-bold text-[#27B985]">
            {formatRupiah(summary.labaBersih)}
          </p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div className="card flex items-center justify-between p-4">
          <span className="text-xs font-medium text-ink-secondary dark:text-slate-400">Piutang Pelanggan (Belum Lunas)</span>
          <span className="text-sm font-bold text-[#d99416]">{formatRupiah(summary.totalPiutang)}</span>
        </div>
        <div className="card flex items-center justify-between p-4">
          <span className="text-xs font-medium text-ink-secondary dark:text-slate-400">Utang ke Supplier</span>
          <span className="text-sm font-bold text-[#F06B78]">{formatRupiah(summary.totalUtang)}</span>
        </div>
      </div>

      <form onSubmit={handleAdd} className="card mt-5 p-5">
        <h2 className="mb-3 text-sm font-bold">Catat Pemasukan / Pengeluaran</h2>
        <div className="grid gap-3 sm:grid-cols-4">
          <select
            value={form.kind}
            onChange={(e) => setForm({ ...form, kind: e.target.value })}
            className="input-field"
          >
            <option value="EXPENSE">Pengeluaran / Biaya</option>
            <option value="INCOME">Pemasukan Lain / Modal</option>
          </select>
          <input
            required
            placeholder="Kategori (Operasional/Gaji/Modal)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="input-field"
          />
          <input
            required
            placeholder="Keterangan"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="input-field"
          />
          <div className="flex gap-2">
            <input
              type="number"
              required
              min={1}
              placeholder="Nominal (Rp)"
              value={form.amount}
              onChange={(e) => setForm({ ...form, amount: e.target.value })}
              className="input-field"
            />
            <button type="submit" className="btn-primary shrink-0 text-xs">
              Simpan
            </button>
          </div>
        </div>
      </form>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="card p-5">
          <h3 className="mb-3 text-sm font-bold text-[#F06B78]">Riwayat Pengeluaran</h3>
          {expenses.length === 0 ? (
            <p className="text-xs text-ink-secondary dark:text-slate-400">Belum ada pengeluaran tercatat.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {expenses.map((e) => (
                <li key={e.id} className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <div>
                    <p className="font-semibold">{e.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {e.category} · {formatDateID(e.incurredAt)}
                    </p>
                  </div>
                  <span className="font-bold text-[#F06B78]">-{formatRupiah(e.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="card p-5">
          <h3 className="mb-3 text-sm font-bold text-[#27B985]">Riwayat Pemasukan Lain</h3>
          {incomes.length === 0 ? (
            <p className="text-xs text-ink-secondary dark:text-slate-400">Belum ada pemasukan lain tercatat.</p>
          ) : (
            <ul className="space-y-2 text-xs">
              {incomes.map((i) => (
                <li key={i.id} className="flex justify-between border-b border-slate-100 pb-2 dark:border-slate-800">
                  <div>
                    <p className="font-semibold">{i.description}</p>
                    <p className="text-[11px] text-slate-400">
                      {i.category} · {formatDateID(i.receivedAt)}
                    </p>
                  </div>
                  <span className="font-bold text-[#27B985]">+{formatRupiah(i.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </AppShell>
  );
}
