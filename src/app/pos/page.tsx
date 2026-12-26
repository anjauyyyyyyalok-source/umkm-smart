"use client";

import { useEffect, useMemo, useState } from "react";
import { Minus, Plus, Printer, Search, ShoppingCart, Trash2, WifiOff } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { formatDateTimeID, formatRupiah, PAYMENT_METHOD_LABELS } from "@/lib/format";
import { enqueueOfflineTransaction } from "@/lib/offline-queue";

interface Product {
  id: string;
  sku: string;
  barcode: string | null;
  name: string;
  sellPrice: string;
  costPrice: string;
  stock: number;
  unit: string;
  category?: { name: string } | null;
}

interface CartItem {
  product: Product;
  quantity: number;
  discountAmount: number;
}

interface ReceiptData {
  invoiceNo: string;
  transactedAt: string;
  totalAmount: number;
  discountAmount: number;
  paidAmount: number;
  changeAmount: number;
  paymentMethod: string;
  items: { productName: string; quantity: number; subtotal: number }[];
  offline?: boolean;
}

export default function PosPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [voucherCode, setVoucherCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [paidAmount, setPaidAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const [receipt, setReceipt] = useState<ReceiptData | null>(null);

  const loadProducts = async () => {
    try {
      const res = await fetch("/api/products");
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      const json = await res.json();
      setProducts(json.data || []);
    } catch {
      setMessage({ type: "err", text: "Mode offline: gagal memuat produk terbaru." });
    }
  };

  useEffect(() => {
    loadProducts();
  }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        (p.barcode && p.barcode.toLowerCase().includes(q))
    );
  }, [products, query]);

  const addToCart = (product: Product) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.product.id === product.id);
      if (existing) {
        if (existing.quantity >= product.stock) return prev;
        return prev.map((i) =>
          i.product.id === product.id ? { ...i, quantity: i.quantity + 1 } : i
        );
      }
      if (product.stock <= 0) return prev;
      return [...prev, { product, quantity: 1, discountAmount: 0 }];
    });
  };

  const updateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((i) =>
          i.product.id === productId
            ? { ...i, quantity: Math.min(i.product.stock, Math.max(0, i.quantity + delta)) }
            : i
        )
        .filter((i) => i.quantity > 0)
    );
  };

  const subtotal = cart.reduce(
    (s, i) => s + Number(i.product.sellPrice) * i.quantity - i.discountAmount,
    0
  );
  const total = Math.max(0, subtotal - discount);
  const numericPaid = paidAmount === "" ? total : Number(paidAmount);
  const change = Math.max(0, numericPaid - total);

  const handleCheckout = async () => {
    if (cart.length === 0) return;
    setSubmitting(true);
    setMessage(null);

    const payload = {
      voucherCode: voucherCode.trim() || null,
      discountAmount: Number(discount) || 0,
      paidAmount: numericPaid,
      paymentMethod,
      items: cart.map((i) => ({
        productId: i.product.id,
        quantity: i.quantity,
        discountAmount: i.discountAmount,
      })),
    };

    try {
      if (!navigator.onLine) {
        const queued = enqueueOfflineTransaction(payload);
        setReceipt({
          invoiceNo: `OFFLINE-${queued.clientTxnId.slice(0, 6).toUpperCase()}`,
          transactedAt: queued.createdAt,
          totalAmount: total,
          discountAmount: discount,
          paidAmount: numericPaid,
          changeAmount: change,
          paymentMethod,
          items: cart.map((i) => ({
            productName: i.product.name,
            quantity: i.quantity,
            subtotal: Number(i.product.sellPrice) * i.quantity,
          })),
          offline: true,
        });
        setCart([]);
        setDiscount(0);
        setVoucherCode("");
        setPaidAmount("");
        setMessage({
          type: "ok",
          text: "Disimpan offline! Akan otomatis disinkronkan saat internet kembali.",
        });
        return;
      }

      const res = await fetch("/api/transactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        setMessage({ type: "err", text: json.error || "Transaksi gagal." });
        return;
      }

      const t = json.data;
      setReceipt({
        invoiceNo: t.invoiceNo,
        transactedAt: t.transactedAt,
        totalAmount: Number(t.totalAmount),
        discountAmount: Number(t.discountAmount),
        paidAmount: Number(t.paidAmount),
        changeAmount: Number(t.changeAmount),
        paymentMethod: t.paymentMethod,
        items: (t.items || []).map((it: { productName: string; quantity: number; subtotal: string }) => ({
          productName: it.productName,
          quantity: it.quantity,
          subtotal: Number(it.subtotal),
        })),
      });
      setCart([]);
      setDiscount(0);
      setVoucherCode("");
      setPaidAmount("");
      setMessage({ type: "ok", text: `Transaksi ${t.invoiceNo} berhasil disimpan!` });
      loadProducts();
    } catch {
      enqueueOfflineTransaction(payload);
      setMessage({
        type: "ok",
        text: "Koneksi bermasalah — transaksi dimasukkan ke antrian offline.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AppShell
      title="Kasir (POS)"
      subtitle="Scan barcode, kelola keranjang, hitung kembalian otomatis, dan cetak struk PDF"
    >
      {message && (
        <div
          className={`no-print mb-4 rounded-xl border px-4 py-2.5 text-xs font-medium ${
            message.type === "ok"
              ? "border-emerald-200 bg-emerald-50 text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300"
              : "border-rose-200 bg-rose-50 text-rose-700 dark:border-rose-900 dark:bg-rose-950/60 dark:text-rose-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {receipt && (
        <div className="card mb-5 p-5">
          <div className="flex items-start justify-between gap-4 border-b border-dashed border-slate-300 pb-3 dark:border-slate-700">
            <div>
              <h2 className="text-sm font-bold text-ink-primary dark:text-white">
                Struk Transaksi — {receipt.invoiceNo}
              </h2>
              <p className="text-xs text-ink-secondary dark:text-slate-400">
                {formatDateTimeID(receipt.transactedAt)}{" "}
                {receipt.offline && (
                  <span className="ml-1 inline-flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                    <WifiOff className="h-3 w-3" /> Antrian Offline
                  </span>
                )}
              </p>
            </div>
            <div className="no-print flex gap-2">
              <button onClick={() => window.print()} className="btn-secondary py-1.5 text-xs">
                <Printer className="h-3.5 w-3.5" /> Cetak / PDF
              </button>
              <button onClick={() => setReceipt(null)} className="btn-secondary py-1.5 text-xs">
                Tutup
              </button>
            </div>
          </div>
          <div className="mt-3 space-y-1.5 text-xs">
            {receipt.items.map((it, idx) => (
              <div key={idx} className="flex justify-between">
                <span>
                  {it.productName} × {it.quantity}
                </span>
                <span className="font-medium">{formatRupiah(it.subtotal)}</span>
              </div>
            ))}
            <div className="border-t border-slate-200 pt-2 font-bold dark:border-slate-700">
              <div className="flex justify-between">
                <span>Total</span>
                <span>{formatRupiah(receipt.totalAmount)}</span>
              </div>
              <div className="flex justify-between text-ink-secondary dark:text-slate-400 font-normal">
                <span>Bayar ({PAYMENT_METHOD_LABELS[receipt.paymentMethod] || receipt.paymentMethod})</span>
                <span>{formatRupiah(receipt.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-[#647CFF]">
                <span>Kembalian</span>
                <span>{formatRupiah(receipt.changeAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <div className="no-print grid gap-5 lg:grid-cols-3">
        {/* Product Grid */}
        <div className="lg:col-span-2">
          <div className="relative mb-4">
            <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama produk, SKU, atau scan barcode..."
              className="input-field pl-10"
            />
          </div>

          {filtered.length === 0 ? (
            <div className="card p-10 text-center text-sm text-ink-secondary dark:text-slate-400">
              Belum ada produk yang cocok. Tambahkan produk terlebih dahulu di menu Produk.
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {filtered.map((p) => (
                <button
                  key={p.id}
                  onClick={() => addToCart(p)}
                  disabled={p.stock <= 0}
                  className="card flex flex-col justify-between p-4 text-left transition hover:border-[#647CFF]/60 hover:-translate-y-0.5 disabled:opacity-50"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-medium text-slate-400">{p.sku}</span>
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-semibold ${
                          p.stock <= 5
                            ? "bg-rose-100 text-rose-700 dark:bg-rose-950 dark:text-rose-300"
                            : "bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                        }`}
                      >
                        Stok {p.stock}
                      </span>
                    </div>
                    <h3 className="mt-1.5 text-sm font-semibold text-ink-primary dark:text-white">
                      {p.name}
                    </h3>
                  </div>
                  <p className="mt-3 text-base font-bold text-[#647CFF] dark:text-brand-400">
                    {formatRupiah(p.sellPrice)}
                  </p>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cart & Checkout */}
        <div className="card flex h-fit flex-col p-5">
          <div className="mb-4 flex items-center gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
            <ShoppingCart className="h-4 w-4 text-[#647CFF]" />
            <h2 className="text-sm font-bold text-ink-primary dark:text-white">
              Keranjang ({cart.reduce((s, i) => s + i.quantity, 0)})
            </h2>
          </div>

          {cart.length === 0 ? (
            <p className="py-8 text-center text-xs text-ink-secondary dark:text-slate-400">
              Pilih produk di samping untuk mulai transaksi.
            </p>
          ) : (
            <div className="space-y-3">
              {cart.map((item) => (
                <div
                  key={item.product.id}
                  className="flex items-center justify-between gap-2 border-b border-slate-100 pb-2.5 dark:border-slate-800"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ink-primary dark:text-white">
                      {item.product.name}
                    </p>
                    <p className="text-[11px] text-ink-secondary dark:text-slate-400">
                      {formatRupiah(item.product.sellPrice)}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => updateQty(item.product.id, -1)}
                      className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <span className="w-6 text-center text-xs font-bold">{item.quantity}</span>
                    <button
                      onClick={() => updateQty(item.product.id, 1)}
                      className="rounded-lg border border-slate-200 p-1 hover:bg-slate-100 dark:border-slate-700"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                    <button
                      onClick={() => updateQty(item.product.id, -item.quantity)}
                      className="ml-1 text-[#F06B78] hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 text-xs dark:border-slate-800">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                  Diskon (Rp)
                </label>
                <input
                  type="number"
                  min={0}
                  value={discount}
                  onChange={(e) => setDiscount(Number(e.target.value) || 0)}
                  className="input-field py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                  Kode Voucher
                </label>
                <input
                  value={voucherCode}
                  onChange={(e) => setVoucherCode(e.target.value.toUpperCase())}
                  placeholder="PROMO10"
                  className="input-field py-1.5 text-xs"
                />
              </div>
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                Metode Pembayaran
              </label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value)}
                className="input-field py-1.5 text-xs"
              >
                {Object.entries(PAYMENT_METHOD_LABELS).map(([k, v]) => (
                  <option key={k} value={k}>
                    {v}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1 block font-medium text-slate-600 dark:text-slate-400">
                Nominal Dibayar (kosongkan = pas)
              </label>
              <input
                type="number"
                min={0}
                value={paidAmount}
                onChange={(e) => setPaidAmount(e.target.value)}
                placeholder={String(total)}
                className="input-field py-1.5 text-xs"
              />
            </div>

            <div className="space-y-1 rounded-xl bg-slate-50 p-3 dark:bg-slate-800/60">
              <div className="flex justify-between text-ink-secondary dark:text-slate-400">
                <span>Subtotal</span>
                <span>{formatRupiah(subtotal)}</span>
              </div>
              <div className="flex justify-between text-base font-bold text-ink-primary dark:text-white">
                <span>Total Bayar</span>
                <span>{formatRupiah(total)}</span>
              </div>
              <div className="flex justify-between font-semibold text-[#647CFF]">
                <span>{numericPaid < total ? "Sisa (DP / Piutang)" : "Kembalian"}</span>
                <span>
                  {formatRupiah(numericPaid < total ? total - numericPaid : change)}
                </span>
              </div>
            </div>

            <button
              onClick={handleCheckout}
              disabled={cart.length === 0 || submitting}
              className="btn-primary w-full"
            >
              {submitting ? "Memproses..." : "Simpan & Proses Pembayaran"}
            </button>
          </div>
        </div>
      </div>
    </AppShell>
  );
}
