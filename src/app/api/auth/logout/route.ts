import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { clearSessionCookie, hashToken, SESSION_COOKIE_NAME } from "@/lib/auth";

export async function POST() {
  try {
    const rawToken = cookies().get(SESSION_COOKIE_NAME)?.value;
    if (rawToken) {
      await prisma.session.deleteMany({
        where: { tokenHash: hashToken(rawToken) },
      });
    }
  } catch (err) {
    console.error("Logout cleanup error:", err);
  }
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}
