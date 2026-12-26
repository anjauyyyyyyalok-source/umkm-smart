import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { productSchema } from "@/lib/validation";
import { logAudit } from "@/lib/audit";

export async function GET(req: Request) {
  const { ctx, error } = await requireAuth("product:read");
  if (error) return error;

  const { searchParams } = new URL(req.url);
  const q = searchParams.get("q")?.trim() || "";
  const categoryId = searchParams.get("categoryId")?.trim() || "";

  const products = await prisma.product.findMany({
    where: {
      businessId: ctx.businessId,
      deletedAt: null,
      ...(categoryId ? { categoryId } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { barcode: { contains: q, mode: "insensitive" } },
            ],
          }
        : {}),
    },
    include: {
      category: { select: { id: true, name: true } },
      variants: { where: { isActive: true } },
    },
    orderBy: { createdAt: "desc" },
  });

  return NextResponse.json({ data: products });
}

export async function POST(req: Request) {
  const { ctx, error } = await requireAuth("product:write");
  if (error) return error;

  try {
    const body = await req.json();
    const parsed = productSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Data produk tidak valid" },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          businessId: ctx.businessId,
          sku: data.sku.trim().toUpperCase(),
          barcode: data.barcode || null,
          name: data.name.trim(),
          description: data.description || null,
          categoryId: data.categoryId || null,
          imageUrl: data.imageUrl || null,
          costPrice: data.costPrice,
          sellPrice: data.sellPrice,
          unit: data.unit,
          stock: data.stock,
          minStock: data.minStock,
          isCatalogVisible: data.isCatalogVisible ?? true,
          isActive: data.isActive ?? true,
        },
      });

      await tx.inventory.create({
        data: {
          businessId: ctx.businessId,
          productId: created.id,
          quantity: data.stock,
          minQuantity: data.minStock,
        },
      });

      if (data.stock > 0) {
        await tx.stockMovement.create({
          data: {
            businessId: ctx.businessId,
            productId: created.id,
            userId: ctx.userId,
            type: "IN",
            quantity: data.stock,
            balanceBefore: 0,
            balanceAfter: data.stock,
            unitCost: data.costPrice,
            referenceType: "INITIAL",
            note: "Stok awal produk",
          },
        });
      }

      return created;
    });

    await logAudit({
      businessId: ctx.businessId,
      userId: ctx.userId,
      action: "CREATE_PRODUCT",
      entity: "Product",
      entityId: product.id,
      details: { sku: product.sku, name: product.name },
    });

    return NextResponse.json({ data: product }, { status: 201 });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "";
    if (message.includes("Unique constraint")) {
      return NextResponse.json({ error: "Kode/SKU produk sudah digunakan." }, { status: 409 });
    }
    return NextResponse.json({ error: "Gagal menambah produk." }, { status: 500 });
  }
}
