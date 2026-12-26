"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Copy, ExternalLink, Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatRupiah } from "@/lib/format";

interface Voucher {
  id: string;
  code: string;
  title: string;
  discountType: string;
  discountValue: string;
  minPurchase: string;
  usedCount: number;
  isActive: boolean;
}

export default function MarketingPage() {
  const [vouchers, setVouchers] = useState<Voucher[]>([]);
  const [slug, setSlug] = useState("");
  const [form, setForm] = useState({
    code: "",
    title: "",
    discountType: "PERCENT",
    discountValue: "10",
    minPurchase: "50000",
  });
  const [copied, setCopied] = useState(false);

  const load = async () => {
    const [vRes, meRes] = await Promise.all([fetch("/api/vouchers"), fetch("/api/auth/me")]);
    if (vRes.status === 401) {
      window.location.href = "/login";
      return;
    }
    const vJson = await vRes.json();
    const meJson = await meRes.json();
    setVouchers(vJson.data || []);
    setSlug(meJson.business?.slug || "");
  };

  useEffect(() => {
    load();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/vouchers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm({ code: "", title: "", discountType: "PERCENT", discountValue: "10", minPurchase: "50000" });
      load();
    }
  };

  const catalogUrl = slug
    ? `${typeof window !== "undefined" ? window.location.origin : ""}/katalog/${slug}`
    : "";

  const copyLink = () => {
    if (!catalogUrl) return;
    navigator.clipboard.writeText(catalogUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <AppShell
      title="Marketing & Katalog Digital"
      subtitle="Kelola kode voucher, promo diskon, dan bagikan tautan katalog produk online Anda"
    >
      <div className="card mb-5 p-5">
        <h2 className="text-sm font-bold text-ink-primary dark:text-white">
          Tautan Katalog Digital Anda
        </h2>
        <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
          Bagikan tautan ini ke WhatsApp, Instagram, atau bio TikTok agar pelanggan bisa langsung melihat produk &amp; memesan.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input readOnly value={catalogUrl || "Memuat..."} className="input-field max-w-md flex-1 text-xs" />
          <button onClick={copyLink} className="btn-secondary text-xs">
            <Copy className="h-3.5 w-3.5" /> {copied ? "Tersalin!" : "Salin Link"}
          </button>
          {slug && (
            <Link href={`/katalog/${slug}`} target="_blank" className="btn-primary text-xs">
              <ExternalLink className="h-3.5 w-3.5" /> Buka Katalog
            </Link>
          )}
        </div>
      </div>

      <form onSubmit={handleAdd} className="card mb-5 p-5">
        <h2 className="mb-3 text-sm font-bold">Buat Kode Voucher Baru</h2>
        <div className="grid gap-3 sm:grid-cols-5">
          <input
            required
            placeholder="Kode (PROMO10)"
            value={form.code}
            onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="input-field"
          />
          <input
            required
            placeholder="Judul Promo"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input-field"
          />
          <select
            value={form.discountType}
            onChange={(e) => setForm({ ...form, discountType: e.target.value })}
            className="input-field"
          >
            <option value="PERCENT">Persen (%)</option>
            <option value="FIXED">Nominal (Rp)</option>
          </select>
          <input
            type="number"
            required
            min={1}
            placeholder="Nilai Diskon"
            value={form.discountValue}
            onChange={(e) => setForm({ ...form, discountValue: e.target.value })}
            className="input-field"
          />
          <button type="submit" className="btn-primary text-xs">
            <Plus className="h-4 w-4" /> Buat Voucher
          </button>
        </div>
      </form>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {vouchers.length === 0 ? (
          <div className="card col-span-full p-8 text-center text-xs text-ink-secondary dark:text-slate-400">
            Belum ada voucher promo aktif.
          </div>
        ) : (
          vouchers.map((v) => (
            <div key={v.id} className="card p-4">
              <div className="flex items-center justify-between">
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 font-mono text-xs font-bold text-brand-700 dark:bg-brand-950 dark:text-brand-300">
                  {v.code}
                </span>
                <span className="text-[11px] text-slate-400">Dipakai {v.usedCount}×</span>
              </div>
              <p className="mt-2 text-sm font-semibold">{v.title}</p>
              <p className="mt-1 text-xs text-ink-secondary dark:text-slate-400">
                Diskon:{" "}
                {v.discountType === "PERCENT"
                  ? `${v.discountValue}%`
                  : formatRupiah(v.discountValue)}{" "}
                · Min belanja {formatRupiah(v.minPurchase)}
              </p>
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
