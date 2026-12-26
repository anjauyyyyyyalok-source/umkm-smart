import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

export async function GET() {
  const { ctx, error } = await requireAuth();
  if (error) return error;

  const business = await prisma.business.findUnique({
    where: { id: ctx.businessId },
    include: { setting: true },
  });

  return NextResponse.json({
    user: { id: ctx.userId, name: ctx.name, email: ctx.email, role: ctx.role },
    business,
  });
}
