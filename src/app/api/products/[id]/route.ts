import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { ctx, error } = await requireAuth("product:write");
  if (error) return error;

  const existing = await prisma.product.findFirst({
    where: { id: params.id, businessId: ctx.businessId, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  try {
    const body = await req.json();
    const parsed = productSchema.partial().safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const updated = await prisma.product.update({
      where: { id: existing.id },
      data: {
        ...parsed.data,
        ...(parsed.data.sku ? { sku: parsed.data.sku.trim().toUpperCase() } : {}),
        imageUrl: parsed.data.imageUrl === "" ? null : parsed.data.imageUrl,
      },
    });

    await logAudit({
      businessId: ctx.businessId,
      userId: ctx.userId,
      action: "UPDATE_PRODUCT",
      entity: "Product",
      entityId: updated.id,
      details: { name: updated.name },
    });

    return NextResponse.json({ data: updated });
  } catch {
    return NextResponse.json({ error: "Gagal memperbarui produk." }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const { ctx, error } = await requireAuth("product:write");
  if (error) return error;

  const existing = await prisma.product.findFirst({
    where: { id: params.id, businessId: ctx.businessId, deletedAt: null },
  });
  if (!existing) {
    return NextResponse.json({ error: "Produk tidak ditemukan." }, { status: 404 });
  }

  // Soft delete agar riwayat transaksi lama tetap utuh
  await prisma.product.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), isActive: false },
  });

  await logAudit({
    businessId: ctx.businessId,
    userId: ctx.userId,
    action: "DELETE_PRODUCT",
    entity: "Product",
    entityId: existing.id,
    details: { name: existing.name },
  });

  return NextResponse.json({ ok: true });
}
