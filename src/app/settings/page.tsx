"use client";

import { useEffect, useState } from "react";
import { Save } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { BUSINESS_CATEGORY_LABELS } from "@/lib/format";

export default function SettingsPage() {
  const [form, setForm] = useState({
    businessName: "",
    category: "RETAIL_FASHION",
    whatsapp: "",
    city: "",
    address: "",
    description: "",
    receiptFooter: "Terima kasih telah berbelanja!",
    enableKulinerModule: false,
    enableFashionModule: false,
    enableCustomModule: false,
    catalogEnabled: true,
  });
  const [members, setMembers] = useState<{ role: string; user: { name: string; email: string } }[]>([]);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => {
        if (res.status === 401) {
          window.location.href = "/login";
          return null;
        }
        return res.json();
      })
      .then((json) => {
        if (!json?.business) return;
        const b = json.business;
        const s = b.setting || {};
        setForm({
          businessName: b.name || "",
          category: b.category || "RETAIL_FASHION",
          whatsapp: b.whatsapp || "",
          city: b.city || "",
          address: b.address || "",
          description: b.description || "",
          receiptFooter: s.receiptFooter || "",
          enableKulinerModule: Boolean(s.enableKulinerModule),
          enableFashionModule: Boolean(s.enableFashionModule),
          enableCustomModule: Boolean(s.enableCustomModule),
          catalogEnabled: s.catalogEnabled !== false,
        });
        setMembers(json.members || []);
      });
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("");
    const res = await fetch("/api/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setMsg(res.ok ? "Pengaturan berhasil disimpan." : "Gagal menyimpan pengaturan (khusus Owner).");
  };

  return (
    <AppShell
      title="Pengaturan Bisnis & Modul"
      subtitle="Sesuaikan profil toko, kategori usaha, modul khusus UMKM, dan hak akses tim"
    >
      <form onSubmit={handleSave} className="space-y-5">
        <div className="card p-5">
          <h2 className="mb-4 text-sm font-bold">Profil Usaha</h2>
          {msg && (
            <div className="mb-3 rounded-lg bg-brand-50 px-3 py-2 text-xs font-medium text-brand-700 dark:bg-brand-950 dark:text-brand-300">
              {msg}
            </div>
          )}
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-semibold">Nama Bisnis</label>
              <input
                value={form.businessName}
                onChange={(e) => setForm({ ...form, businessName: e.target.value })}
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Kategori UMKM</label>
              <select
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                className="input-field"
              >
                {Object.entries(BUSINESS_CATEGORY_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">WhatsApp Bisnis</label>
              <input
                value={form.whatsapp}
                onChange={(e) => setForm({ ...form, whatsapp: e.target.value })}
                placeholder="62812xxxxxxxx"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">Kota / Kabupaten</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="input-field"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-semibold">Catatan Footer Struk</label>
              <input
                value={form.receiptFooter}
                onChange={(e) => setForm({ ...form, receiptFooter: e.target.value })}
                className="input-field"
              />
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-3 text-sm font-bold">Modul Khusus Berdasarkan Jenis UMKM</h2>
          <div className="space-y-3 text-xs">
            {[
              {
                key: "enableKulinerModule",
                title: "Modul Kuliner (F&B)",
                desc: "Aktifkan nomor meja, tipe Dine-in/Takeaway, dan status dapur.",
              },
              {
                key: "enableFashionModule",
                title: "Modul Fashion & Retail",
                desc: "Aktifkan varian ukuran/warna, SKU per varian, dan retur barang.",
              },
              {
                key: "enableCustomModule",
                title: "Modul Bucket, Mahar & Dekorasi",
                desc: "Aktifkan custom spec, upload referensi desain, biaya bahan & jasa, serta jadwal pemasangan.",
              },
              {
                key: "catalogEnabled",
                title: "Katalog Digital Publik",
                desc: "Izinkan pelanggan membuka katalog online melalui tautan khusus toko Anda.",
              },
            ].map((m) => (
              <label
                key={m.key}
                className="flex cursor-pointer items-start justify-between gap-4 rounded-xl border border-slate-200 p-3.5 dark:border-slate-800"
              >
                <div>
                  <p className="font-semibold text-ink-primary dark:text-white">{m.title}</p>
                  <p className="text-[11px] text-ink-secondary dark:text-slate-400">{m.desc}</p>
                </div>
                <input
                  type="checkbox"
                  checked={Boolean(form[m.key as keyof typeof form])}
                  onChange={(e) => setForm({ ...form, [m.key]: e.target.checked })}
                  className="mt-1 h-4 w-4 accent-brand-600"
                />
              </label>
            ))}
          </div>
        </div>

        <button type="submit" className="btn-primary">
          <Save className="h-4 w-4" /> Simpan Perubahan
        </button>
      </form>

      <div className="card mt-5 p-5">
        <h2 className="mb-3 text-sm font-bold">Pengguna &amp; Hak Akses (RBAC)</h2>
        <ul className="divide-y divide-slate-100 text-xs dark:divide-slate-800">
          {members.map((m, idx) => (
            <li key={idx} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold">{m.user.name}</p>
                <p className="text-[11px] text-ink-secondary dark:text-slate-400">{m.user.email}</p>
              </div>
              <span className="rounded-md bg-brand-50 px-2 py-0.5 font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                {m.role}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </AppShell>
  );
}
