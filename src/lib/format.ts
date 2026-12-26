export function formatRupiah(value: number | string | null | undefined): string {
  const num = Number(value ?? 0);
  if (Number.isNaN(num)) return "Rp0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatNumber(value: number | string | null | undefined): string {
  return new Intl.NumberFormat("id-ID").format(Number(value ?? 0));
}

export function formatDateID(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(date));
}

export function formatDateTimeID(date: string | Date | null | undefined): string {
  if (!date) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(date));
}

export function calculateMarginPercent(cost: number, sell: number): number {
  if (sell <= 0) return 0;
  return Math.round(((sell - cost) / sell) * 1000) / 10;
}

export function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 60);
}

export function buildWhatsAppUrl(phone: string | null | undefined, message: string): string {
  if (!phone) return "#";
  let cleaned = phone.replace(/\D/g, "");
  if (cleaned.startsWith("0")) cleaned = "62" + cleaned.slice(1);
  if (!cleaned.startsWith("62")) cleaned = "62" + cleaned;
  return `https://wa.me/${cleaned}?text=${encodeURIComponent(message)}`;
}

export function generateInvoiceNo(prefix = "INV"): string {
  const now = new Date();
  const y = now.getFullYear().toString().slice(-2);
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const rand = Math.random().toString(36).substring(2, 7).toUpperCase();
  return `${prefix}-${y}${m}${d}-${rand}`;
}

export const BUSINESS_CATEGORY_LABELS: Record<string, string> = {
  RETAIL_FASHION: "Toko Retail & Pakaian",
  KULINER: "Makanan & Minuman (F&B)",
  WARUNG_KELONTONG: "Warung & Toko Kelontong",
  BUCKET_HADIAH: "Bucket Bunga & Hadiah",
  MAHAR_SESERAHAN: "Mahar & Seserahan",
  DEKORASI_ACARA: "Dekorasi Pernikahan & Acara",
  PERCETAKAN_JASA: "Percetakan & Jasa",
  ONLINE_RESELLER: "Bisnis Online & Reseller",
};

export const ORDER_STATUS_LABELS: Record<string, string> = {
  MENUNGGU: "Menunggu",
  DIPROSES: "Diproses",
  DIKERJAKAN: "Dikerjakan",
  SIAP_DIAMBIL: "Siap Diambil",
  DIKIRIM: "Dikirim",
  SELESAI: "Selesai",
  DIBATALKAN: "Dibatalkan",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  CASH: "Tunai",
  QRIS: "QRIS",
  BANK_TRANSFER: "Transfer Bank",
  EWALLET: "E-Wallet",
  DEBIT_CREDIT: "Debit / Kredit",
  OTHER: "Lainnya",
};
