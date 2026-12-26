import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const { ctx, error } = await requireAuth("report:read");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const period = searchParams.get("period") || "monthly"; // daily | weekly | monthly | yearly
  const format = searchParams.get("format") || "json"; // json | csv

  const now = new Date();
  let startDate = new Date(now.getFullYear(), now.getMonth(), 1);
  if (period === "daily") {
    startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  } else if (period === "weekly") {
    startDate = new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000);
  } else if (period === "yearly") {
    startDate = new Date(now.getFullYear(), 0, 1);
  }

  const [txns, expenses, topProducts, lowStock] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        businessId: ctx.businessId,
        status: { not: "VOIDED" },
        transactedAt: { gte: startDate },
      },
      include: { customer: { select: { name: true } } },
      orderBy: { transactedAt: "desc" },
    }),
    prisma.expense.aggregate({
      where: { businessId: ctx.businessId, incurredAt: { gte: startDate } },
      _sum: { amount: true },
    }),
    prisma.transactionItem.groupBy({
      by: ["productId", "productName"],
      where: {
        transaction: {
          businessId: ctx.businessId,
          status: { not: "VOIDED" },
          transactedAt: { gte: startDate },
        },
      },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 10,
    }),
    prisma.product.findMany({
      where: { businessId: ctx.businessId, deletedAt: null },
      select: { sku: true, name: true, stock: true, minStock: true, costPrice: true, unit: true },
      orderBy: { stock: "asc" },
      take: 20,
    }),
  ]);

  if (format === "csv") {
    const header = "No Invoice,Tanggal,Pelanggan,Metode,Subtotal,Diskon,Total,HPP,Laba Kotor,Status\n";
    const rows = txns
      .map(
        (t) =>
          [
            t.invoiceNo,
            new Date(t.transactedAt).toISOString().slice(0, 10),
            `"${(t.customer?.name || "Umum").replace(/"/g, '""')}"`,
            t.paymentMethod,
            Number(t.subtotal),
            Number(t.discountAmount),
            Number(t.totalAmount),
            Number(t.totalCost),
            Number(t.grossProfit),
            t.status,
          ].join(",")
      )
      .join("\n");

    return new NextResponse(header + rows, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="laporan-umkm-smart-${period}.csv"`,
      },
    });
  }

  const omzet = txns.reduce((s, t) => s + Number(t.totalAmount), 0);
  const hpp = txns.reduce((s, t) => s + Number(t.totalCost), 0);
  const labaKotor = txns.reduce((s, t) => s + Number(t.grossProfit), 0);
  const totalBiaya = Number(expenses._sum.amount ?? 0);

  return NextResponse.json({
    period,
    startDate,
    summary: {
      totalTransaksi: txns.length,
      omzet,
      hpp,
      labaKotor,
      totalBiaya,
      labaBersih: labaKotor - totalBiaya,
    },
    transactions: txns,
    topProducts: topProducts.map((p) => ({
      name: p.productName,
      qty: Number(p._sum.quantity ?? 0),
      revenue: Number(p._sum.subtotal ?? 0),
    })),
    lowStock,
  });
}
