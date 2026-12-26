import { z } from "zod";

export const registerSchema = z.object({
  name: z.string().min(2, "Nama minimal 2 karakter").max(100),
  email: z.string().email("Email tidak valid").toLowerCase(),
  password: z.string().min(8, "Password minimal 8 karakter").max(128),
  phone: z.string().max(25).optional(),
  businessName: z.string().min(2, "Nama bisnis minimal 2 karakter").max(120),
  category: z.enum([
    "RETAIL_FASHION",
    "KULINER",
    "WARUNG_KELONTONG",
    "BUCKET_HADIAH",
    "MAHAR_SESERAHAN",
    "DEKORASI_ACARA",
    "PERCETAKAN_JASA",
    "ONLINE_RESELLER",
  ]),
});

export const loginSchema = z.object({
  email: z.string().email("Email tidak valid").toLowerCase(),
  password: z.string().min(1, "Password wajib diisi"),
});

export const productSchema = z.object({
  sku: z.string().min(1, "Kode/SKU wajib diisi").max(50),
  barcode: z.string().max(64).optional().nullable(),
  name: z.string().min(1, "Nama produk wajib diisi").max(150),
  description: z.string().max(1000).optional().nullable(),
  categoryId: z.string().optional().nullable(),
  imageUrl: z.string().url("URL gambar tidak valid").optional().nullable().or(z.literal("")),
  costPrice: z.coerce.number().min(0, "Harga modal tidak boleh negatif"),
  sellPrice: z.coerce.number().min(0, "Harga jual tidak boleh negatif"),
  unit: z.string().min(1).max(30).default("pcs"),
  stock: z.coerce.number().int().min(0).default(0),
  minStock: z.coerce.number().int().min(0).default(5),
  isCatalogVisible: z.boolean().optional().default(true),
  isActive: z.boolean().optional().default(true),
});

export const stockAdjustSchema = z.object({
  productId: z.string().min(1),
  type: z.enum(["IN", "OUT", "ADJUSTMENT", "RETURN"]),
  quantity: z.coerce.number().int().positive("Jumlah harus lebih dari 0"),
  unitCost: z.coerce.number().min(0).optional(),
  note: z.string().max(255).optional(),
});

export const transactionCreateSchema = z.object({
  clientTxnId: z.string().max(100).optional(),
  customerId: z.string().optional().nullable(),
  voucherCode: z.string().max(50).optional().nullable(),
  discountAmount: z.coerce.number().min(0).default(0),
  paidAmount: z.coerce.number().min(0),
  paymentMethod: z.enum(["CASH", "QRIS", "BANK_TRANSFER", "EWALLET", "DEBIT_CREDIT", "OTHER"]),
  tableNumber: z.string().max(20).optional().nullable(),
  orderType: z.enum(["DINE_IN", "TAKEAWAY", "DELIVERY"]).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().min(1),
        variantName: z.string().max(100).optional().nullable(),
        quantity: z.coerce.number().int().positive(),
        discountAmount: z.coerce.number().min(0).default(0),
        notes: z.string().max(200).optional().nullable(),
      })
    )
    .min(1, "Keranjang tidak boleh kosong"),
});

export const orderCreateSchema = z.object({
  customerId: z.string().optional().nullable(),
  deadline: z.string().optional().nullable(),
  scheduleDate: z.string().optional().nullable(),
  laborCost: z.coerce.number().min(0).default(0),
  materialCost: z.coerce.number().min(0).default(0),
  downPayment: z.coerce.number().min(0).default(0),
  referenceUrl: z.string().url().optional().nullable().or(z.literal("")),
  customerNotes: z.string().max(1000).optional().nullable(),
  internalNotes: z.string().max(1000).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.string().optional().nullable(),
        itemName: z.string().min(1).max(150),
        variantInfo: z.string().max(100).optional().nullable(),
        quantity: z.coerce.number().int().positive(),
        unitPrice: z.coerce.number().min(0),
        customSpec: z.string().max(500).optional().nullable(),
      })
    )
    .min(1, "Minimal 1 item pesanan"),
});

export const customerSchema = z.object({
  name: z.string().min(1, "Nama pelanggan wajib diisi").max(120),
  whatsapp: z.string().max(30).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  address: z.string().max(400).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
  loyaltyTier: z.enum(["REGULAR", "SILVER", "GOLD", "VIP"]).optional().default("REGULAR"),
});

export const supplierSchema = z.object({
  name: z.string().min(1, "Nama supplier wajib diisi").max(120),
  contact: z.string().max(100).optional().nullable(),
  whatsapp: z.string().max(30).optional().nullable(),
  email: z.string().email().optional().nullable().or(z.literal("")),
  address: z.string().max(400).optional().nullable(),
  notes: z.string().max(500).optional().nullable(),
});

export const financeEntrySchema = z.object({
  kind: z.enum(["INCOME", "EXPENSE"]),
  category: z.string().min(1).max(60),
  description: z.string().min(1).max(255),
  amount: z.coerce.number().positive("Nominal harus lebih dari 0"),
  paymentMethod: z.enum(["CASH", "QRIS", "BANK_TRANSFER", "EWALLET", "DEBIT_CREDIT", "OTHER"]).default("CASH"),
  date: z.string().optional(),
});

export const voucherSchema = z.object({
  code: z.string().min(2).max(30).transform((v) => v.toUpperCase().trim()),
  title: z.string().min(2).max(120),
  discountType: z.enum(["PERCENT", "FIXED"]),
  discountValue: z.coerce.number().positive(),
  minPurchase: z.coerce.number().min(0).default(0),
  maxDiscount: z.coerce.number().positive().optional().nullable(),
  usageLimit: z.coerce.number().int().positive().optional().nullable(),
  expiresAt: z.string().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});
