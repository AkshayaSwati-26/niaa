import { NextResponse } from "next/server";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { admin } from "@/lib/auth";

export const GET = admin(async (request) => {
  const url = new URL(request.url);
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const pageSize = Math.min(100, Math.max(10, Number(url.searchParams.get("pageSize")) || 25));
  const search = (url.searchParams.get("search") || "").trim();
  const entity = url.searchParams.get("entity") || undefined;
  const direction: Prisma.SortOrder = url.searchParams.get("direction") === "asc" ? "asc" : "desc";
  const sort = url.searchParams.get("sort");
  const orderBy = sort === "action" ? { action: direction } : sort === "entity" ? { entity: direction } : sort === "entityId" ? { entityId: direction } : { createdAt: direction };
  const where = {
    ...(entity ? { entity } : {}),
    ...(search ? { OR: [
      { action: { contains: search, mode: "insensitive" as const } },
      { entity: { contains: search, mode: "insensitive" as const } },
      { entityId: { contains: search, mode: "insensitive" as const } },
      { staff: { name: { contains: search, mode: "insensitive" as const } } },
      { staff: { email: { contains: search, mode: "insensitive" as const } } },
    ] } : {}),
  };
  const [total, rows] = await db.$transaction([
    db.auditLog.count({ where }),
    db.auditLog.findMany({ where, include: { staff: { select: { name: true, email: true } } }, orderBy, skip: (page - 1) * pageSize, take: pageSize }),
  ]);
  return NextResponse.json({ rows, total, page, pageSize });
}, "audit:read");
