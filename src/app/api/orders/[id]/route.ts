import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const patchOrderSchema = z.object({
  status: z
    .enum([
      "MENUNGGU",
      "DIPROSES",
      "DIKERJAKAN",
      "SIAP_DIAMBIL",
      "DIKIRIM",
      "SELESAI",
      "DIBATALKAN",
    ])
    .optional(),
  addPayment: z.coerce.number().min(0).optional(),
  kitchenStatus: z.string().max(40).optional(),
  internalNotes: z.string().max(1000).optional(),
});

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { ctx, error } = await requireAuth("order:write");
  if (error) return error;

  const existing = await prisma.order.findFirst({
    where: { id: params.id, businessId: ctx.businessId },
  });
  if (!existing) {
    return NextResponse.json({ error: "Pesanan tidak ditemukan." }, { status: 404 });
  }

  const body = await req.json();
  const parsed = patchOrderSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const addPayment = parsed.data.addPayment ?? 0;
  const newDownPayment = Number(existing.downPayment) + addPayment;
  const newRemaining = Math.max(0, Number(existing.totalAmount) - newDownPayment);

  const updated = await prisma.$transaction(async (tx) => {
    const order = await tx.order.update({
      where: { id: existing.id },
      data: {
        ...(parsed.data.status ? { status: parsed.data.status } : {}),
        ...(parsed.data.kitchenStatus !== undefined
          ? { kitchenStatus: parsed.data.kitchenStatus }
          : {}),
        ...(parsed.data.internalNotes !== undefined
          ? { internalNotes: parsed.data.internalNotes }
          : {}),
        ...(addPayment > 0
          ? { downPayment: newDownPayment, remainingAmount: newRemaining }
          : {}),
      },
      include: { customer: true, items: true },
    });

    if (addPayment > 0) {
      await tx.payment.create({
        data: {
          businessId: ctx.businessId,
          orderId: order.id,
          amount: addPayment,
          method: "BANK_TRANSFER",
          note: newRemaining === 0 ? "Pelunasan pesanan" : "Pembayaran cicilan pesanan",
        },
      });
    }

    return order;
  });

  await logAudit({
    businessId: ctx.businessId,
    userId: ctx.userId,
    action: "UPDATE_ORDER",
    entity: "Order",
    entityId: updated.id,
    details: { status: updated.status, addPayment },
  });

  return NextResponse.json({ data: updated });
}
