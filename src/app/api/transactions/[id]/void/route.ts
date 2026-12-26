import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const voidSchema = z.object({
  reason: z.string().min(3, "Alasan pembatalan minimal 3 karakter").max(255),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { ctx, error } = await requireAuth("pos:void");
  if (error) return error;

  const body = await req.json();
  const parsed = voidSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const txn = await prisma.transaction.findFirst({
    where: { id: params.id, businessId: ctx.businessId },
    include: { items: true },
  });
  if (!txn) {
    return NextResponse.json({ error: "Transaksi tidak ditemukan." }, { status: 404 });
  }
  if (txn.status === "VOIDED") {
    return NextResponse.json({ error: "Transaksi sudah dibatalkan sebelumnya." }, { status: 400 });
  }

  const updated = await prisma.$transaction(async (tx) => {
    const voided = await tx.transaction.update({
      where: { id: txn.id },
      data: {
        status: "VOIDED",
        voidReason: parsed.data.reason,
        voidedByUserId: ctx.userId,
        voidedAt: new Date(),
      },
    });

    for (const item of txn.items) {
      const prod = await tx.product.findUnique({ where: { id: item.productId } });
      if (!prod) continue;
      const newStock = prod.stock + item.quantity;
      await tx.product.update({ where: { id: prod.id }, data: { stock: newStock } });
      await tx.stockMovement.create({
        data: {
          businessId: ctx.businessId,
          productId: prod.id,
          userId: ctx.userId,
          type: "VOID_RESTORE",
          quantity: item.quantity,
          balanceBefore: prod.stock,
          balanceAfter: newStock,
          referenceType: "VOID",
          referenceId: txn.id,
          note: `Pembatalan ${txn.invoiceNo}: ${parsed.data.reason}`,
        },
      });
    }

    return voided;
  });

  await logAudit({
    businessId: ctx.businessId,
    userId: ctx.userId,
    action: "VOID_TRANSACTION",
    entity: "Transaction",
    entityId: txn.id,
    details: { invoiceNo: txn.invoiceNo, reason: parsed.data.reason },
  });

  return NextResponse.json({ data: updated });
}
