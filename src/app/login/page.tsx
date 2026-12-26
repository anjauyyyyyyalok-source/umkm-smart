"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Store } from "lucide-react";
import { AmbientBackdrop } from "@/components/GlassUI";
import { ThemeToggle } from "@/components/ThemeToggle";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Login gagal.");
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

      <div className="glass-surface animate-glass-in w-full max-w-md p-8">
        <div className="relative z-10 mb-7 flex items-center gap-3.5">
          <div
            className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-glow"
            style={{ background: "linear-gradient(135deg, #647CFF 0%, #98A9FF 100%)" }}
          >
            <Store className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-ink-primary dark:text-white">
              Masuk UMKM SMART
            </h1>
            <p className="text-xs text-ink-secondary dark:text-slate-400">
              Akses ruang kerja digital bisnis Anda
            </p>
          </div>
        </div>

        {error && (
          <div className="relative z-10 mb-4 rounded-2xl border border-[#F06B78]/40 bg-[#F06B78]/15 px-4 py-2.5 text-xs font-medium text-[#c03949] dark:text-rose-200">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="relative z-10 space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-primary dark:text-slate-300">
              Email
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@bisnisanda.com"
              className="input-field"
            />
          </div>
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-primary dark:text-slate-300">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan password"
              className="input-field"
            />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3">
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            Masuk ke Dashboard
          </button>
        </form>

        <p className="relative z-10 mt-6 text-center text-xs text-ink-secondary dark:text-slate-400">
          Belum punya akun?{" "}
          <Link href="/register" className="font-semibold text-[#647CFF] hover:underline dark:text-[#A8B8FF]">
            Daftarkan bisnis Anda
          </Link>
        </p>
      </div>
    </div>
  );
}
