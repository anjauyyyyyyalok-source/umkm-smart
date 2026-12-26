import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { supplierSchema } from "@/lib/validation";

export async function GET() {
  const { ctx, error } = await requireAuth("inventory:read");
  if (error) return error;

  const suppliers = await prisma.supplier.findMany({
    where: { businessId: ctx.businessId, deletedAt: null },
    include: { purchases: { orderBy: { purchasedAt: "desc" }, take: 5 } },
    orderBy: { name: "asc" },
  });
  return NextResponse.json({ data: suppliers });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("inventory:write");
  if (error) return error;

  const body = await req.json();
  const parsed = supplierSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const supplier = await prisma.supplier.create({
    data: {
      businessId: ctx.businessId,
      name: parsed.data.name,
      contact: parsed.data.contact || null,
      whatsapp: parsed.data.whatsapp || null,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      notes: parsed.data.notes || null,
    },
  });
  return NextResponse.json({ data: supplier }, { status: 201 });
}
