import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { stockAdjustSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("inventory:write");
  if (error) return error;

  const body = await req.json();
  const parsed = stockAdjustSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Input penyesuaian tidak valid" },
      { status: 400 }
    );
  }

  const { productId, type, quantity, unitCost, note } = parsed.data;
  const product = await prisma.product.findFirst({
    where: { id: productId, businessId: ctx.businessId, deletedAt: null },
  });
  if (!product) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  const delta = type === "OUT" ? -quantity : type === "ADJUSTMENT" ? quantity - product.stock : quantity;
  const newStock = product.stock + delta;

  if (newStock < 0) {
    return NextResponse.json({ error: "Stok tidak mencukupi untuk pengurangan ini." }, { status: 400 });
  }

  const result = await prisma.$transaction(async (tx) => {
    const updated = await tx.product.update({
      where: { id: product.id },
      data: {
        stock: newStock,
        ...(unitCost !== undefined && type === "IN" ? { costPrice: unitCost } : {}),
      },
    });

    await tx.inventory.upsert({
      where: { productId: product.id },
      create: {
        businessId: ctx.businessId,
        productId: product.id,
        quantity: newStock,
        minQuantity: product.minStock,
        lastRestockedAt: type === "IN" ? new Date() : null,
      },
      update: {
        quantity: newStock,
        ...(type === "IN" ? { lastRestockedAt: new Date() } : {}),
      },
    });

    const movement = await tx.stockMovement.create({
      data: {
        businessId: ctx.businessId,
        productId: product.id,
        userId: ctx.userId,
        type,
        quantity: delta,
        balanceBefore: product.stock,
        balanceAfter: newStock,
        unitCost: unitCost ?? product.costPrice,
        referenceType: "MANUAL",
        note: note || `Penyesuaian stok (${type})`,
      },
    });

    return { updated, movement };
  });

  await logAudit({
    businessId: ctx.businessId,
    userId: ctx.userId,
    action: "ADJUST_STOCK",
    entity: "Product",
    entityId: product.id,
    details: { type, before: product.stock, after: newStock, note },
  });

  return NextResponse.json({ data: result });
}
