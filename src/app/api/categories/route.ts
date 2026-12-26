import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";

const categorySchema = z.object({
  name: z.string().min(1, "Nama kategori wajib diisi").max(80),
  description: z.string().max(255).optional(),
});

export async function GET() {
  const { ctx, error } = await requireAuth("product:read");
  if (error) return error;

  const categories = await prisma.category.findMany({
    where: { businessId: ctx.businessId, deletedAt: null },
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
  });
  return NextResponse.json({ data: categories });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("product:write");
  if (error) return error;

  const body = await req.json();
  const parsed = categorySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  try {
    const category = await prisma.category.create({
      data: {
        businessId: ctx.businessId,
        name: parsed.data.name.trim(),
        description: parsed.data.description || null,
      },
    });
    return NextResponse.json({ data: category }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Kategori sudah ada." }, { status: 409 });
  }
}
