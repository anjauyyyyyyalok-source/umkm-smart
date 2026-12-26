"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { buildWhatsAppUrl, formatRupiah } from "@/lib/format";

interface Customer {
  id: string;
  name: string;
  whatsapp: string | null;
  address: string | null;
  loyaltyTier: string;
  loyaltyPoints: number;
  totalSpent: string;
  visitCount: number;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ name: "", whatsapp: "", address: "", notes: "" });

  const load = async () => {
    const res = await fetch("/api/customers");
    if (res.status === 401) {
      window.location.href = "/login";
      return;
    }
    const json = await res.json();
    setCustomers(json.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({ name: "", whatsapp: "", address: "", notes: "" });
      load();
    }
  };

  return (
    <AppShell
      title="Pelanggan (CRM)"
      subtitle="Kelola data pelanggan, poin loyalitas, total belanja, dan follow-up WhatsApp"
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-ink-secondary dark:text-slate-400">{customers.length} pelanggan terdaftar</p>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Tambah Pelanggan
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-5 p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              required
              placeholder="Nama Pelanggan"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="No. WhatsApp (08xxx)"
              value={form.whatsapp}
              onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Alamat"
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              className="input-field"
            />
            <input
              placeholder="Catatan preferensi"
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              className="input-field"
            />
          </div>
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-xs">
              Batal
            </button>
            <button type="submit" className="btn-primary text-xs">
              Simpan
            </button>
          </div>
        </form>
      )}

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-ink-secondary dark:text-slate-400 dark:bg-slate-800/50">
              <tr>
                <th className="px-4 py-3">Nama</th>
                <th className="px-4 py-3">WhatsApp</th>
                <th className="px-4 py-3">Tier</th>
                <th className="px-4 py-3">Poin</th>
                <th className="px-4 py-3">Total Belanja</th>
                <th className="px-4 py-3 text-right">Kontak</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/50 dark:divide-white/10">
              {customers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-ink-secondary dark:text-slate-400">
                    Belum ada data pelanggan.
                  </td>
                </tr>
              ) : (
                customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 font-semibold">{c.name}</td>
                    <td className="px-4 py-3">{c.whatsapp || "-"}</td>
                    <td className="px-4 py-3">
                      <span className="rounded-md bg-brand-50 px-2 py-0.5 text-[10px] font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                        {c.loyaltyTier}
                      </span>
                    </td>
                    <td className="px-4 py-3">{c.loyaltyPoints}</td>
                    <td className="px-4 py-3 font-semibold">{formatRupiah(c.totalSpent)}</td>
                    <td className="px-4 py-3 text-right">
                      {c.whatsapp && (
                        <a
                          href={buildWhatsAppUrl(c.whatsapp, `Halo Kak ${c.name}!`)}
                          target="_blank"
                          rel="noreferrer"
                          className="font-semibold text-[#27B985] hover:underline"
                        >
                          Chat WA
                        </a>
                      )}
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
