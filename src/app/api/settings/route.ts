import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireAuth } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

const settingsSchema = z.object({
  businessName: z.string().min(2).max(120).optional(),
  category: z
    .enum([
      "RETAIL_FASHION",
      "KULINER",
      "WARUNG_KELONTONG",
      "BUCKET_HADIAH",
      "MAHAR_SESERAHAN",
      "DEKORASI_ACARA",
      "PERCETAKAN_JASA",
      "ONLINE_RESELLER",
    ])
    .optional(),
  whatsapp: z.string().max(30).optional().nullable(),
  address: z.string().max(400).optional().nullable(),
  city: z.string().max(100).optional().nullable(),
  description: z.string().max(500).optional().nullable(),
  receiptFooter: z.string().max(255).optional().nullable(),
  taxPercent: z.coerce.number().min(0).max(100).optional(),
  enableKulinerModule: z.boolean().optional(),
  enableFashionModule: z.boolean().optional(),
  enableCustomModule: z.boolean().optional(),
  catalogEnabled: z.boolean().optional(),
  lowStockThreshold: z.coerce.number().int().min(0).optional(),
});

export async function GET() {
  const { ctx, error } = await requireAuth("settings:read");
  if (error) return error;

  const [business, members] = await Promise.all([
    prisma.business.findUnique({
      where: { id: ctx.businessId },
      include: { setting: true },
    }),
    prisma.businessMember.findMany({
      where: { businessId: ctx.businessId },
      include: { user: { select: { id: true, name: true, email: true, phone: true } } },
    }),
  ]);

  return NextResponse.json({ business, members, currentRole: ctx.role });
}

export async function PATCH(req: Request) {
  const { ctx, error } = await requireAuth("settings:write");
  if (error) return error;

  const body = await req.json();
  const parsed = settingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues[0]?.message }, { status: 400 });
  }

  const d = parsed.data;
  await prisma.$transaction(async (tx) => {
    await tx.business.update({
      where: { id: ctx.businessId },
      data: {
        ...(d.businessName ? { name: d.businessName } : {}),
        ...(d.category ? { category: d.category } : {}),
        ...(d.whatsapp !== undefined ? { whatsapp: d.whatsapp } : {}),
        ...(d.address !== undefined ? { address: d.address } : {}),
        ...(d.city !== undefined ? { city: d.city } : {}),
        ...(d.description !== undefined ? { description: d.description } : {}),
      },
    });

    await tx.setting.upsert({
      where: { businessId: ctx.businessId },
      create: {
        businessId: ctx.businessId,
        receiptFooter: d.receiptFooter ?? undefined,
        taxPercent: d.taxPercent ?? 0,
        enableKulinerModule: d.enableKulinerModule ?? false,
        enableFashionModule: d.enableFashionModule ?? false,
        enableCustomModule: d.enableCustomModule ?? false,
        catalogEnabled: d.catalogEnabled ?? true,
        lowStockThreshold: d.lowStockThreshold ?? 5,
      },
      update: {
        ...(d.receiptFooter !== undefined ? { receiptFooter: d.receiptFooter } : {}),
        ...(d.taxPercent !== undefined ? { taxPercent: d.taxPercent } : {}),
        ...(d.enableKulinerModule !== undefined
          ? { enableKulinerModule: d.enableKulinerModule }
          : {}),
        ...(d.enableFashionModule !== undefined
          ? { enableFashionModule: d.enableFashionModule }
          : {}),
        ...(d.enableCustomModule !== undefined
          ? { enableCustomModule: d.enableCustomModule }
          : {}),
        ...(d.catalogEnabled !== undefined ? { catalogEnabled: d.catalogEnabled } : {}),
        ...(d.lowStockThreshold !== undefined
          ? { lowStockThreshold: d.lowStockThreshold }
          : {}),
      },
    });
  });

  await logAudit({
    businessId: ctx.businessId,
    userId: ctx.userId,
    action: "UPDATE_SETTINGS",
    entity: "Setting",
    entityId: ctx.businessId,
  });

  return NextResponse.json({ ok: true });
}
