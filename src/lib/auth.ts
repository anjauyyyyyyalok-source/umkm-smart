import crypto from "crypto";
import bcrypt from "bcryptjs";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { Role } from "@prisma/client";
import { prisma } from "./prisma";
import { hasPermission, Permission } from "./rbac";

export const SESSION_COOKIE_NAME = "umkm_smart_session";
const SESSION_TTL_DAYS = 14;

export function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export async function createSession(userId: string, businessId: string) {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 24 * 60 * 60 * 1000);

  await prisma.session.create({
    data: {
      userId,
      businessId,
      tokenHash,
      expiresAt,
    },
  });

  return { rawToken, expiresAt };
}

export function attachSessionCookie(res: NextResponse, rawToken: string, expiresAt: Date) {
  res.cookies.set(SESSION_COOKIE_NAME, rawToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE_NAME, "", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0,
  });
}

export interface AuthContext {
  userId: string;
  email: string;
  name: string;
  businessId: string;
  businessName: string;
  businessSlug: string;
  role: Role;
}

export async function getAuthContext(): Promise<AuthContext | null> {
  const cookieStore = cookies();
  const rawToken = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const session = await prisma.session.findUnique({
    where: { tokenHash },
    include: {
      user: { select: { id: true, email: true, name: true, isActive: true } },
      business: { select: { id: true, name: true, slug: true, isActive: true } },
    },
  });

  if (!session || session.expiresAt < new Date() || !session.user.isActive) {
    return null;
  }

  let businessId = session.businessId;
  let businessName = session.business?.name ?? "";
  let businessSlug = session.business?.slug ?? "";

  if (!businessId || !session.business?.isActive) {
    const firstMember = await prisma.businessMember.findFirst({
      where: { userId: session.userId, isActive: true },
      include: { business: { select: { id: true, name: true, slug: true, isActive: true } } },
    });
    if (!firstMember || !firstMember.business.isActive) return null;
    businessId = firstMember.businessId;
    businessName = firstMember.business.name;
    businessSlug = firstMember.business.slug;
  }

  const membership = await prisma.businessMember.findUnique({
    where: {
      businessId_userId: { businessId, userId: session.userId },
    },
  });

  if (!membership || !membership.isActive) return null;

  return {
    userId: session.user.id,
    email: session.user.email,
    name: session.user.name,
    businessId,
    businessName,
    businessSlug,
    role: membership.role,
  };
}

export async function requireAuth(permission?: Permission): Promise<
  | { ctx: AuthContext; error: null }
  | { ctx: null; error: NextResponse }
> {
  const ctx = await getAuthContext();
  if (!ctx) {
    return {
      ctx: null,
      error: NextResponse.json({ error: "Sesi tidak valid. Silakan login kembali." }, { status: 401 }),
    };
  }
  if (permission && !hasPermission(ctx.role, permission)) {
    return {
      ctx: null,
      error: NextResponse.json({ error: "Akses ditolak untuk peran Anda." }, { status: 403 }),
    };
  }
  return { ctx, error: null };
}
