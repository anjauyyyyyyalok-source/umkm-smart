import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(
  _req: Request,
  { params }: { params: { slug: string } }
) {
  const business = await prisma.business.findUnique({
    where: { slug: params.slug },
    include: { setting: true },
  });

  if (!business || !business.isActive || business.setting?.catalogEnabled === false) {
    return NextResponse.json({ error: "Katalog tidak ditemukan." }, { status: 404 });
  }

  const products = await prisma.product.findMany({
    where: {
      businessId: business.id,
      deletedAt: null,
      isActive: true,
      isCatalogVisible: true,
    },
    include: { category: { select: { name: true } } },
    orderBy: { name: "asc" },
  });

  return NextResponse.json({
    business: {
      name: business.name,
      slug: business.slug,
      category: business.category,
      whatsapp: business.whatsapp,
      city: business.city,
      description: business.description,
      logoUrl: business.logoUrl,
    },
    products: products.map((p) => ({
      id: p.id,
      sku: p.sku,
      name: p.name,
      description: p.description,
      category: p.category?.name ?? "Umum",
      imageUrl: p.imageUrl,
      sellPrice: Number(p.sellPrice),
      unit: p.unit,
      stock: p.stock,
    })),
  });
}
