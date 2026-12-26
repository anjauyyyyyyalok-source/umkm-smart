import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { orderCreateSchema } from "@/lib/validation";
import { generateInvoiceNo } from "@/lib/format";
import { logAudit } from "@/lib/audit";

export async function GET() {
  const { ctx, error } = await requireAuth("order:read");
  if (error) return error;

  const orders = await prisma.order.findMany({
    where: { businessId: ctx.businessId },
    include: {
      customer: { select: { id: true, name: true, whatsapp: true } },
      items: true,
    },
    orderBy: [{ deadline: "asc" }, { createdAt: "desc" }],
  });
  return NextResponse.json({ data: orders });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("order:write");
  if (error) return error;

  const body = await req.json();
  const parsed = orderCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Data pesanan tidak valid" },
      { status: 400 }
    );
  }

  const input = parsed.data;
  const itemsTotal = input.items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0);
  const totalAmount = itemsTotal + input.laborCost;
  const remainingAmount = Math.max(0, totalAmount - input.downPayment);

  const order = await prisma.$transaction(async (tx) => {
    const created = await tx.order.create({
      data: {
        businessId: ctx.businessId,
        customerId: input.customerId || null,
        orderNo: generateInvoiceNo("ORD"),
        status: "MENUNGGU",
        totalAmount,
        laborCost: input.laborCost,
        materialCost: input.materialCost,
        downPayment: input.downPayment,
        remainingAmount,
        deadline: input.deadline ? new Date(input.deadline) : null,
        scheduleDate: input.scheduleDate ? new Date(input.scheduleDate) : null,
        referenceUrl: input.referenceUrl || null,
        customerNotes: input.customerNotes || null,
        internalNotes: input.internalNotes || null,
        items: {
          create: input.items.map((i) => ({
            productId: i.productId || null,
            itemName: i.itemName,
            variantInfo: i.variantInfo || null,
            quantity: i.quantity,
            unitPrice: i.unitPrice,
            subtotal: i.quantity * i.unitPrice,
            customSpec: i.customSpec || null,
          })),
        },
      },
      include: { items: true, customer: true },
    });

    if (input.downPayment > 0) {
      await tx.payment.create({
        data: {
          businessId: ctx.businessId,
          orderId: created.id,
          amount: input.downPayment,
          method: "BANK_TRANSFER",
          note: `DP pesanan ${created.orderNo}`,
        },
      });
    }

    if (remainingAmount > 0) {
      await tx.debt.create({
        data: {
          businessId: ctx.businessId,
          type: "RECEIVABLE",
          status: input.downPayment > 0 ? "PARTIAL" : "UNPAID",
          customerId: input.customerId || null,
          orderId: created.id,
          totalAmount,
          paidAmount: input.downPayment,
          dueDate: input.deadline ? new Date(input.deadline) : null,
          notes: `Sisa pelunasan ${created.orderNo}`,
        },
      });
    }

    return created;
  });

  await logAudit({
    businessId: ctx.businessId,
    userId: ctx.userId,
    action: "CREATE_ORDER",
    entity: "Order",
    entityId: order.id,
    details: { orderNo: order.orderNo, totalAmount, downPayment: input.downPayment },
  });

  return NextResponse.json({ data: order }, { status: 201 });
}
