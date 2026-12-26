import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { customerSchema } from "@/lib/validation";

export async function GET(req: Request) {
  const { ctx, error } = await requireAuth("customer:read");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";

  const customers = await prisma.customer.findMany({
    where: {
      businessId: ctx.businessId,
      deletedAt: null,
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { whatsapp: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      debts: { where: { status: { not: "PAID" } } },
    },
    orderBy: { totalSpent: "desc" },
  });

  return NextResponse.json({ data: customers });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("customer:write");
  if (error) return error;

  const body = await req.json();
  const parsed = customerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const customer = await prisma.customer.create({
    data: {
      businessId: ctx.businessId,
      name: parsed.data.name,
      whatsapp: parsed.data.whatsapp || null,
      email: parsed.data.email || null,
      address: parsed.data.address || null,
      notes: parsed.data.notes || null,
      loyaltyTier: parsed.data.loyaltyTier ?? "REGULAR",
    },
  });

  return NextResponse.json({ data: customer }, { status: 201 });
}
