"use client";

import { useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import {
  buildWhatsAppUrl,
  formatDateID,
  formatRupiah,
  ORDER_STATUS_LABELS,
} from "@/lib/format";

interface Order {
  id: string;
  orderNo: string;
  status: string;
  totalAmount: string;
  downPayment: string;
  remainingAmount: string;
  deadline: string | null;
  customerNotes: string | null;
  customer?: { name: string; whatsapp: string | null } | null;
  items: { itemName: string; quantity: number }[];
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    itemName: "",
    quantity: "1",
    unitPrice: "",
    laborCost: "0",
    downPayment: "0",
    deadline: "",
    customerNotes: "",
  });

  const load = async () => {
    const res = await fetch("/api/orders");
    if (res.status === 401) {
      window.location.href = "/login";
      return;
    }
    const json = await res.json();
    setOrders(json.data || []);
  };

  useEffect(() => {
    load();
  }, []);

  const createOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch("/api/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        deadline: form.deadline || null,
        laborCost: Number(form.laborCost) || 0,
        downPayment: Number(form.downPayment) || 0,
        customerNotes: form.customerNotes || null,
        items: [
          {
            itemName: form.itemName,
            quantity: Number(form.quantity) || 1,
            unitPrice: Number(form.unitPrice) || 0,
          },
        ],
      }),
    });
    if (res.ok) {
      setShowForm(false);
      setForm({
        itemName: "",
        quantity: "1",
        unitPrice: "",
        laborCost: "0",
        downPayment: "0",
        deadline: "",
        customerNotes: "",
      });
      load();
    }
  };

  const updateStatus = async (id: string, status: string) => {
    await fetch(`/api/orders/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
    load();
  };

  return (
    <AppShell
      title="Manajemen Pesanan"
      subtitle="Pantau pesanan custom, deadline, DP & sisa pelunasan, serta status pengerjaan"
    >
      <div className="mb-4 flex items-center justify-between">
        <p className="text-xs text-ink-secondary dark:text-slate-400">{orders.length} pesanan tercatat</p>
        <button onClick={() => setShowForm(!showForm)} className="btn-primary text-xs">
          <Plus className="h-4 w-4" /> Buat Pesanan
        </button>
      </div>

      {showForm && (
        <form onSubmit={createOrder} className="card mb-5 p-5">
          <h2 className="mb-3 text-sm font-bold">Pesanan Baru / Custom</h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            <input
              required
              placeholder="Nama item / pesanan custom"
              value={form.itemName}
              onChange={(e) => setForm({ ...form, itemName: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              required
              min={1}
              placeholder="Jumlah"
              value={form.quantity}
              onChange={(e) => setForm({ ...form, quantity: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              required
              min={0}
              placeholder="Harga satuan (Rp)"
              value={form.unitPrice}
              onChange={(e) => setForm({ ...form, unitPrice: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              min={0}
              placeholder="Biaya jasa / pengerjaan (Rp)"
              value={form.laborCost}
              onChange={(e) => setForm({ ...form, laborCost: e.target.value })}
              className="input-field"
            />
            <input
              type="number"
              min={0}
              placeholder="DP Dibayar (Rp)"
              value={form.downPayment}
              onChange={(e) => setForm({ ...form, downPayment: e.target.value })}
              className="input-field"
            />
            <input
              type="date"
              value={form.deadline}
              onChange={(e) => setForm({ ...form, deadline: e.target.value })}
              className="input-field"
            />
          </div>
          <input
            placeholder="Catatan khusus pelanggan / spesifikasi desain"
            value={form.customerNotes}
            onChange={(e) => setForm({ ...form, customerNotes: e.target.value })}
            className="input-field mt-3"
          />
          <div className="mt-4 flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary text-xs">
              Batal
            </button>
            <button type="submit" className="btn-primary text-xs">
              Simpan Pesanan
            </button>
          </div>
        </form>
      )}

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {orders.length === 0 ? (
          <div className="card col-span-full p-10 text-center text-sm text-ink-secondary dark:text-slate-400">
            Belum ada pesanan aktif.
          </div>
        ) : (
          orders.map((o) => (
            <div key={o.id} className="card flex flex-col justify-between p-5">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-[#647CFF]">{o.orderNo}</p>
                    <p className="text-sm font-semibold text-ink-primary dark:text-white">
                      {o.items.map((i) => `${i.itemName} (${i.quantity})`).join(", ")}
                    </p>
                  </div>
                  <select
                    value={o.status}
                    onChange={(e) => updateStatus(o.id, e.target.value)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-semibold dark:border-slate-700 dark:bg-slate-800"
                  >
                    {Object.entries(ORDER_STATUS_LABELS).map(([k, v]) => (
                      <option key={k} value={k}>
                        {v}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="mt-3 space-y-1 text-xs text-slate-600 dark:text-slate-400">
                  <p>Deadline: {formatDateID(o.deadline)}</p>
                  <p>Total: {formatRupiah(o.totalAmount)}</p>
                  <p>DP: {formatRupiah(o.downPayment)}</p>
                  <p className="font-semibold text-[#d99416]">
                    Sisa: {formatRupiah(o.remainingAmount)}
                  </p>
                  {o.customerNotes && (
                    <p className="rounded-lg bg-slate-50 p-2 text-[11px] dark:bg-slate-800/60">
                      {o.customerNotes}
                    </p>
                  )}
                </div>
              </div>
              {o.customer?.whatsapp && (
                <a
                  href={buildWhatsAppUrl(
                    o.customer.whatsapp,
                    `Halo ${o.customer.name}, status pesanan ${o.orderNo} Anda saat ini: ${ORDER_STATUS_LABELS[o.status]}.`
                  )}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-secondary mt-4 py-1.5 text-xs"
                >
                  Kirim Update via WhatsApp
                </a>
              )}
            </div>
          ))
        )}
      </div>
    </AppShell>
  );
}
