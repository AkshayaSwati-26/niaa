import { NextResponse } from "next/server";
import { adminId, currentStaff, sameOrigin } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(request: Request) {
  if (!sameOrigin(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const staff = await currentStaff();
  const id = adminId();
  if (staff && id) {
    await db.$transaction([
      db.auditLog.create({ data: { staffId: staff.id, action: "SIGN_OUT_EVERYWHERE", entity: "staff", entityId: staff.id } }),
      db.staff.update({ where: { id: staff.id }, data: { tokenVersion: { increment: 1 } } }),
    ]);
  }
  const response = NextResponse.json({ ok: true });
  response.cookies.set("niaa_admin", "", { ...({ path: "/", httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const }), maxAge: 0 });
  response.headers.set("Cache-Control", "no-store, private");
  return response;
}
