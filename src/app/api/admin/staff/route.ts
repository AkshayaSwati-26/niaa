import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { db } from "@/lib/db";
import { admin, currentStaff } from "@/lib/auth";
import { hash } from "@/lib/auth";

const createStaff = z.object({
  name: z.string().trim().min(2).max(100),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()),
  password: z.string().min(12).max(200),
  role: z.enum(["OWNER", "MANAGER", "CASHIER", "CONTENT", "SUPPORT"]),
});

export const GET = admin(async (request) => {
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get("pageSize")) || 25));
  const search = (url.searchParams.get("search") || "").trim();
  const direction: Prisma.SortOrder = url.searchParams.get("direction") === "asc" ? "asc" : "desc";
  const sort = url.searchParams.get("sort");
  const orderBy = sort === "name" ? { name: direction } : sort === "email" ? { email: direction } : sort === "role" ? { role: direction } : sort === "active" ? { active: direction } : sort === "lastLoginAt" ? { lastLoginAt: direction } : { createdAt: direction };
  const where = search ? { OR: [{ name: { contains: search, mode: "insensitive" as const } }, { email: { contains: search, mode: "insensitive" as const } }] } : {};
  const [total, rows] = await db.$transaction([
    db.staff.count({ where }),
    db.staff.findMany({ where, orderBy, skip: (page - 1) * pageSize, take: pageSize,
      select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true } }),
  ]);
  return NextResponse.json({ rows, total, page, pageSize });
}),
POST = admin(async (request) => {
  const actor = await currentStaff();
  const parsed = createStaff.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Enter a name, valid email, password (12+ characters), and role." }, { status: 400 });
  try {
    const staff = await db.$transaction(async (tx) => {
      const created = await tx.staff.create({ data: { ...parsed.data, passwordHash: hash(parsed.data.password) },
        select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true } });
      await tx.auditLog.create({ data: { staffId: actor?.id, action: "CREATE", entity: "staff", entityId: created.id, before: Prisma.DbNull, after: { name: created.name, email: created.email, role: created.role, active: created.active } } });
      return created;
    });
    return NextResponse.json(staff, { status: 201 });
  } catch (error: any) {
    if (error?.code === "P2002") return NextResponse.json({ error: "A staff account with that email already exists." }, { status: 409 });
    throw error;
  }
});
