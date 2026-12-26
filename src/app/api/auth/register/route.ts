import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { registerSchema } from "@/lib/validation";
import { attachSessionCookie, createSession, hashPassword } from "@/lib/auth";
import { slugify } from "@/lib/format";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Input tidak valid" },
        { status: 400 }
      );
    }

    const { name, email, password, phone, businessName, category } = parsed.data;
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email sudah terdaftar. Silakan login." },
        { status: 409 }
      );
    }

    const baseSlug = slugify(businessName) || "toko-umkm";
    const uniqueSlug = `${baseSlug}-${Math.random().toString(36).slice(2, 6)}`;
    const passwordHash = await hashPassword(password);

    const { user, business } = await prisma.$transaction(async (tx) => {
      const createdUser = await tx.user.create({
        data: { name, email, phone: phone || null, passwordHash },
      });

      const createdBusiness = await tx.business.create({
        data: {
          name: businessName,
          slug: uniqueSlug,
          category,
          whatsapp: phone || null,
        },
      });

      await tx.businessMember.create({
        data: {
          businessId: createdBusiness.id,
          userId: createdUser.id,
          role: Role.OWNER,
        },
      });

      await tx.setting.create({
        data: {
          businessId: createdBusiness.id,
          enableKulinerModule: category === "KULINER",
          enableFashionModule: category === "RETAIL_FASHION",
          enableCustomModule:
            category === "BUCKET_HADIAH" ||
            category === "MAHAR_SESERAHAN" ||
            category === "DEKORASI_ACARA",
        },
      });

      return { user: createdUser, business: createdBusiness };
    });

    await logAudit({
      businessId: business.id,
      userId: user.id,
      action: "REGISTER_BUSINESS",
      entity: "Business",
      entityId: business.id,
      details: { businessName, category },
    });

    const { rawToken, expiresAt } = await createSession(user.id, business.id);
    const res = NextResponse.json(
      {
        user: { id: user.id, name: user.name, email: user.email },
        business: { id: business.id, name: business.name, slug: business.slug, category },
        role: Role.OWNER,
      },
      { status: 201 }
    );
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    console.error("Register error:", err);
    return NextResponse.json({ error: "Gagal mendaftarkan akun." }, { status: 500 });
  }
}
