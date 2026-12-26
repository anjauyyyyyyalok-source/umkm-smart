import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { loginSchema } from "@/lib/validation";
import { attachSessionCookie, createSession, verifyPassword } from "@/lib/auth";
import { logAudit } from "@/lib/audit";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Email atau password tidak valid" },
        { status: 400 }
      );
    }

    const { email, password } = parsed.data;
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        businessMembers: {
          where: { isActive: true },
          include: { business: true },
          orderBy: { createdAt: "asc" },
        },
      },
    });

    if (!user || !user.isActive) {
      return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return NextResponse.json({ error: "Email atau password salah." }, { status: 401 });
    }

    const activeMember = user.businessMembers.find((m) => m.business.isActive);
    if (!activeMember) {
      return NextResponse.json({ error: "Tidak ada bisnis aktif terhubung." }, { status: 403 });
    }

    const { rawToken, expiresAt } = await createSession(user.id, activeMember.businessId);
    await logAudit({
      businessId: activeMember.businessId,
      userId: user.id,
      action: "LOGIN",
      entity: "User",
      entityId: user.id,
    });

    const res = NextResponse.json({
      user: { id: user.id, name: user.name, email: user.email },
      business: {
        id: activeMember.business.id,
        name: activeMember.business.name,
        slug: activeMember.business.slug,
        category: activeMember.business.category,
      },
      role: activeMember.role,
    });
    attachSessionCookie(res, rawToken, expiresAt);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Gagal memproses login." }, { status: 500 });
  }
}
