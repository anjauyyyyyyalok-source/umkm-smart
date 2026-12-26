import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { ctx, error } = await requireAuth("inventory:read");
  if (error) return error;

  const [products, movements] = await Promise.all([
    prisma.product.findMany({
      where: { businessId: ctx.businessId, deletedAt: null },
      select: {
        id: true,
        sku: true,
        name: true,
        stock: true,
        minStock: true,
        unit: true,
        costPrice: true,
        sellPrice: true,
      },
      orderBy: { name: "asc" },
    }),
    prisma.stockMovement.findMany({
      where: { businessId: ctx.businessId },
      include: {
        product: { select: { name: true, sku: true, unit: true } },
        user: { select: { name: true } },
      },
      orderBy: { createdAt: "desc" },
      take: 50,
    }),
  ]);

  const totalInventoryValue = products.reduce(
    (sum, p) => sum + p.stock * Number(p.costPrice),
    0
  );
  const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;

  return NextResponse.json({
    summary: { totalInventoryValue, lowStockCount, totalSku: products.length },
    products,
    movements,
  });
}
