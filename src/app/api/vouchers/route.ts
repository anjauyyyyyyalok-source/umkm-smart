import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { voucherSchema } from "@/lib/validation";

export async function GET() {
  const { ctx, error } = await requireAuth("marketing:read");
  if (error) return error;

  const vouchers = await prisma.voucher.findMany({
    where: { businessId: ctx.businessId },
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json({ data: vouchers });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("marketing:write");
  if (error) return error;

  const body = await req.json();
  const parsed = voucherSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  try {
    const voucher = await prisma.voucher.create({
      data: {
        businessId: ctx.businessId,
        code: parsed.data.code,
        title: parsed.data.title,
        discountType: parsed.data.discountType,
        discountValue: parsed.data.discountValue,
        minPurchase: parsed.data.minPurchase,
        maxDiscount: parsed.data.maxDiscount ?? null,
        usageLimit: parsed.data.usageLimit ?? null,
        expiresAt: parsed.data.expiresAt ? new Date(parsed.data.expiresAt) : null,
        isActive: parsed.data.isActive ?? true,
      },
    });
    return NextResponse.json({ data: voucher }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kode voucher sudah ada." }, { status: 409 });
  }
}
