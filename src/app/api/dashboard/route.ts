import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET(req: Request) {
  const { ctx, error } = await requireAuth("dashboard:read");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const range = searchParams.get("range") || "daily"; // daily | weekly | monthly

  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfPeriod =
    range === "monthly"
      ? new Date(now.getFullYear(), now.getMonth(), 1)
      : range === "weekly"
        ? new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000)
        : startOfToday;

  const [
    todayTxns,
    periodTxns,
    periodExpenses,
    periodIncomes,
    lowStockProducts,
    pendingOrders,
    topItems,
  ] = await Promise.all([
    prisma.transaction.findMany({
      where: {
        businessId: ctx.businessId,
        status: { not: "VOIDED" },
        transactedAt: { gte: startOfToday },
      },
      select: { totalAmount: true, grossProfit: true, totalCost: true },
    }),
    prisma.transaction.findMany({
      where: {
        businessId: ctx.businessId,
        status: { not: "VOIDED" },
        transactedAt: { gte: startOfPeriod },
      },
      select: { totalAmount: true, grossProfit: true, transactedAt: true },
      orderBy: { transactedAt: "asc" },
    }),
    prisma.expense.aggregate({
      where: { businessId: ctx.businessId, incurredAt: { gte: startOfPeriod } },
      _sum: { amount: true },
    }),
    prisma.income.aggregate({
      where: { businessId: ctx.businessId, receivedAt: { gte: startOfPeriod } },
      _sum: { amount: true },
    }),
    prisma.product.findMany({
      where: { businessId: ctx.businessId, deletedAt: null, isActive: true },
      select: { id: true, name: true, sku: true, stock: true, minStock: true, unit: true },
      orderBy: { stock: "asc" },
      take: 25,
    }),
    prisma.order.count({
      where: {
        businessId: ctx.businessId,
        status: { in: ["MENUNGGU", "DIPROSES", "DIKERJAKAN", "SIAP_DIAMBIL", "DIKIRIM"] },
      },
    }),
    prisma.transactionItem.groupBy({
      by: ["productId", "productName"],
      where: {
        transaction: {
          businessId: ctx.businessId,
          status: { not: "VOIDED" },
          transactedAt: { gte: startOfPeriod },
        },
      },
      _sum: { quantity: true, subtotal: true },
      orderBy: { _sum: { quantity: "desc" } },
      take: 5,
    }),
  ]);

  const omzetHariIni = todayTxns.reduce((sum, t) => sum + Number(t.totalAmount), 0);
  const labaKotorHariIni = todayTxns.reduce((sum, t) => sum + Number(t.grossProfit), 0);
  const totalPengeluaran = Number(periodExpenses._sum.amount ?? 0);
  const totalPemasukanLain = Number(periodIncomes._sum.amount ?? 0);
  const periodOmzet = periodTxns.reduce((sum, t) => sum + Number(t.totalAmount), 0);
  const periodLabaKotor = periodTxns.reduce((sum, t) => sum + Number(t.grossProfit), 0);
  const labaBersih = periodLabaKotor + totalPemasukanLain - totalPengeluaran;

  const lowStockFiltered = lowStockProducts.filter((p) => p.stock <= p.minStock).slice(0, 6);

  const chartMap = new Map<string, { label: string; omzet: number; laba: number }>();
  for (const t of periodTxns) {
    const key = new Date(t.transactedAt).toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "short",
    });
    const prev = chartMap.get(key) ?? { label: key, omzet: 0, laba: 0 };
    prev.omzet += Number(t.totalAmount);
    prev.laba += Number(t.grossProfit);
    chartMap.set(key, prev);
  }

  return NextResponse.json({
    summary: {
      omzetHariIni,
      labaKotorHariIni,
      labaBersih,
      jumlahTransaksiHariIni: todayTxns.length,
      pesananBelumSelesai: pendingOrders,
      totalPemasukan: periodOmzet + totalPemasukanLain,
      totalPengeluaran,
      stokMenipisCount: lowStockFiltered.length,
    },
    chart: Array.from(chartMap.values()),
    topProducts: topItems.map((i) => ({
      productId: i.productId,
      name: i.productName,
      qty: Number(i._sum.quantity ?? 0),
      revenue: Number(i._sum.subtotal ?? 0),
    })),
    lowStock: lowStockFiltered,
  });
}
