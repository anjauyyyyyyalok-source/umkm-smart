import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { transactionCreateSchema } from "@/lib/validation";
import { generateInvoiceNo } from "@/lib/format";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const { ctx, error } = await requireAuth("pos:read");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit") || 50), 200);

  const transactions = await prisma.transaction.findMany({
    where: { businessId: ctx.businessId },
    include: {
      customer: { select: { id: true, name: true, whatsapp: true } },
      user: { select: { name: true } },
      items: true,
    },
    orderBy: { transactedAt: "desc" },
    take: limit,
  });

  return NextResponse.json({ data: transactions });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("pos:create");
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = transactionCreateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data transaksi tidak valid" },
        { status: 400 }
      );
    }

    const input = parsed.data;

    // Cek idempotency key agar sinkronisasi offline tidak pernah menggandakan transaksi
    if (input.clientTxnId) {
      const existing = await prisma.transaction.findUnique({
        where: {
          businessId_clientTxnId: {
            businessId: ctx.businessId,
            clientTxnId: input.clientTxnId,
          },
        },
        include: { items: true },
      });
      if (existing) {
        return NextResponse.json({ data: existing, duplicate: true }, { status: 409 });
      }
    }

    const productIds = input.items.map((i) => i.productId);
    const dbProducts = await prisma.product.findMany({
      where: {
        id: { in: productIds },
        businessId: ctx.businessId,
        deletedAt: null,
        isActive: true,
      },
    });
    const productMap = new Map(dbProducts.map((p) => [p.id, p]));

    for (const item of input.items) {
      const prod = productMap.get(item.productId);
      if (!prod) {
        return NextResponse.json(
          { error: "Salah satu produk tidak ditemukan atau sudah dinonaktifkan." },
          { status: 404 }
        );
      }
      if (prod.stock < item.quantity) {
        return NextResponse.json(
          { error: `Stok "${prod.name}" tidak mencukupi (sisa ${prod.stock}).` },
          { status: 400 }
        );
      }
    }

    // Validasi & hitung diskon voucher di server
    let voucherId: string | null = null;
    let voucherDiscount = 0;
    const rawSubtotal = input.items.reduce((sum, item) => {
      const prod = productMap.get(item.productId)!;
      return sum + Number(prod.sellPrice) * item.quantity - item.discountAmount;
    }, 0);

    if (input.voucherCode) {
      const voucher = await prisma.voucher.findUnique({
        where: {
          businessId_code: {
            businessId: ctx.businessId,
            code: input.voucherCode.toUpperCase().trim(),
          },
        },
      });
      const now = new Date();
      if (
        voucher &&
        voucher.isActive &&
        (!voucher.expiresAt || voucher.expiresAt > now) &&
        (!voucher.usageLimit || voucher.usedCount < voucher.usageLimit) &&
        rawSubtotal >= Number(voucher.minPurchase)
      ) {
        voucherId = voucher.id;
        voucherDiscount =
          voucher.discountType === "PERCENT"
            ? (rawSubtotal * Number(voucher.discountValue)) / 100
            : Number(voucher.discountValue);
        if (voucher.maxDiscount) {
          voucherDiscount = Math.min(voucherDiscount, Number(voucher.maxDiscount));
        }
      }
    }

    const totalDiscount = input.discountAmount + voucherDiscount;
    const totalAmount = Math.max(0, rawSubtotal - totalDiscount);
    const totalCost = input.items.reduce((sum, item) => {
      const prod = productMap.get(item.productId)!;
      return sum + Number(prod.costPrice) * item.quantity;
    }, 0);
    const grossProfit = totalAmount - totalCost;
    const changeAmount = Math.max(0, input.paidAmount - totalAmount);
    const isPartial = input.paidAmount < totalAmount;
    const status = isPartial ? "PARTIAL" : "COMPLETED";

    const txn = await prisma.$transaction(async (tx) => {
      const created = await tx.transaction.create({
        data: {
          businessId: ctx.businessId,
          userId: ctx.userId,
          customerId: input.customerId || null,
          voucherId,
          invoiceNo: generateInvoiceNo("INV"),
          clientTxnId: input.clientTxnId || null,
          subtotal: rawSubtotal,
          discountAmount: totalDiscount,
          totalAmount,
          totalCost,
          grossProfit,
          paidAmount: input.paidAmount,
          changeAmount,
          paymentMethod: input.paymentMethod,
          status,
          tableNumber: input.tableNumber || null,
          orderType: input.orderType || null,
          notes: input.notes || null,
          items: {
            create: input.items.map((item) => {
              const prod = productMap.get(item.productId)!;
              const lineSubtotal = Number(prod.sellPrice) * item.quantity - item.discountAmount;
              return {
                productId: prod.id,
                productName: prod.name,
                variantName: item.variantName || null,
                quantity: item.quantity,
                unitCost: prod.costPrice,
                unitPrice: prod.sellPrice,
                discountAmount: item.discountAmount,
                subtotal: lineSubtotal,
                notes: item.notes || null,
              };
            }),
          },
        },
        include: { items: true, customer: true },
      });

      // Kurangi stok & catat riwayat pergerakan stok
      for (const item of input.items) {
        const prod = productMap.get(item.productId)!;
        const newStock = prod.stock - item.quantity;
        await tx.product.update({
          where: { id: prod.id },
          data: { stock: newStock },
        });
        await tx.inventory.upsert({
          where: { productId: prod.id },
          create: {
            businessId: ctx.businessId,
            productId: prod.id,
            quantity: newStock,
            minQuantity: prod.minStock,
          },
          update: { quantity: newStock },
        });
        await tx.stockMovement.create({
          data: {
            businessId: ctx.businessId,
            productId: prod.id,
            userId: ctx.userId,
            type: "SALE",
            quantity: -item.quantity,
            balanceBefore: prod.stock,
            balanceAfter: newStock,
            unitCost: prod.costPrice,
            referenceType: "TRANSACTION",
            referenceId: created.id,
            note: `Penjualan ${created.invoiceNo}`,
          },
        });
      }

      if (input.paidAmount > 0) {
        await tx.payment.create({
          data: {
            businessId: ctx.businessId,
            transactionId: created.id,
            amount: Math.min(input.paidAmount, totalAmount),
            method: input.paymentMethod,
            note: isPartial ? "Pembayaran sebagian (DP)" : "Pelunasan kasir",
          },
        });
      }

      if (isPartial) {
        await tx.debt.create({
          data: {
            businessId: ctx.businessId,
            type: "RECEIVABLE",
            status: input.paidAmount > 0 ? "PARTIAL" : "UNPAID",
            customerId: input.customerId || null,
            transactionId: created.id,
            totalAmount,
            paidAmount: input.paidAmount,
            notes: `Sisa tagihan ${created.invoiceNo}`,
          },
        });
      }

      if (voucherId) {
        await tx.voucher.update({
          where: { id: voucherId },
          data: { usedCount: { increment: 1 } },
        });
      }

      if (input.customerId) {
        const earnedPoints = Math.floor(totalAmount / 10000);
        await tx.customer.update({
          where: { id: input.customerId },
          data: {
            totalSpent: { increment: new Prisma.Decimal(totalAmount) },
            visitCount: { increment: 1 },
            loyaltyPoints: { increment: earnedPoints },
          },
        });
      }

      return created;
    });

    await logAudit({
      businessId: ctx.businessId,
      userId: ctx.userId,
      action: "CREATE_TRANSACTION",
      entity: "Transaction",
      entityId: txn.id,
      details: { invoiceNo: txn.invoiceNo, totalAmount, grossProfit },
    });

    return NextResponse.json({ data: txn }, { status: 201 });
  } catch (err) {
    console.error("Transaction create error:", err);
    return NextResponse.json({ error: "Gagal menyimpan transaksi." }, { status: 500 });
  }
}
