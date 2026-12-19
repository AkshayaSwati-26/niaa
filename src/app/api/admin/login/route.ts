import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { makeAdminSession, verifyPw, cookieOpts, sameOrigin } from "@/lib/auth";
import { limited } from "@/lib/rate";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  if (await limited(request, "admin-login", 8, 15 * 60 * 1000)) {
    return NextResponse.json({ error: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }
  const payload = await request.json().catch(() => null);
  const email = typeof payload?.email === "string" ? payload.email.trim().toLowerCase() : "";
  const password = typeof payload?.password === "string" ? payload.password : "";
  if (!email || !password) return NextResponse.json({ error: "Email and password are required." }, { status: 400 });

  const staff = await db.staff.findUnique({ where: { email } });
  if (!staff?.active || !verifyPw(password, staff.passwordHash)) {
    return NextResponse.json({ error: "Incorrect email or password." }, { status: 401 });
  }
  const updated = await db.staff.update({ where: { id: staff.id }, data: { lastLoginAt: new Date() } });
  await db.auditLog.create({ data: { staffId: staff.id, action: "LOGIN", entity: "staff", entityId: staff.id, ip: request.headers.get("x-forwarded-for")?.split(",")[0].trim() || null } });
  const response = NextResponse.json({ ok: true, staff: { name: updated.name, role: updated.role } });
  response.cookies.set("niaa_admin", makeAdminSession(staff.id, staff.tokenVersion), cookieOpts);
  response.headers.set("Cache-Control", "no-store, private");
  response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}
