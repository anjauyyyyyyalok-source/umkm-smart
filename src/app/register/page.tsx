"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { BUSINESS_CATEGORY_LABELS } from "@/lib/format";
import { AmbientBackdrop } from "@/components/GlassUI";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    businessName: "",
    category: "RETAIL_FASHION",
  });
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Registrasi gagal.");
        return;
      }
      router.push("/dashboard");
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4 py-10">
      <AmbientBackdrop />
      <div className="absolute right-5 top-5">
        <ThemeToggle />
      </div>

      <div className="glass-surface animate-glass-in w-full max-w-lg p-8">
        <div className="relative z-10 mb-6 flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-glow"
            style={{ background: "linear-gradient(135deg, #647CFF 0%, #98A9FF 100%)" }}
          >
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary dark:text-white">
              Daftar Bisnis Baru
            </h1>
            <p className="text-xs text-ink-secondary dark:text-slate-400">
              Mulai kelola UMKM Anda secara digital dalam 1 menit
            </p>
          </div>
        </div>

        {error && (
          <div className="relative z-10 mb-4 rounded-2xl border border-[#F06B78]/40 bg-[#F06B78]/15 px-4 py-2.5 text-xs font-medium text-[#c03949] dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Nama Pemilik</label>
              <input
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Budi Santoso"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Nomor WhatsApp</label>
              <input
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="0812xxxxxxxx"
                className="input-field"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Nama Usaha / Toko</label>
            <input
              required
              value={form.businessName}
              onChange={(e) => setForm({ ...form, businessName: e.target.value })}
              placeholder="Contoh: Berkah Bouquet & Gift"
              className="input-field"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold">Kategori Usaha</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="input-field"
            >
              {Object.entries(BUSINESS_CATEGORY_LABELS).map(([key, label]) => (
                <option key={key} value={key}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Email</label>
              <input
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="nama@email.com"
                className="input-field"
              />
            </div>
            <div>
              <label className="mb-1.5 block text-xs font-semibold">Password (min 8)</label>
              <input
                type="password"
                required
                minLength={8}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="••••••••"
                className="input-field"
              />
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Buat Akun &amp; Mulai
          </button>
        </form>

        <p className="relative z-10 mt-6 text-center text-xs text-ink-secondary dark:text-slate-400">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-[#647CFF] hover:underline dark:text-[#A8B8FF]">
            Masuk di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
