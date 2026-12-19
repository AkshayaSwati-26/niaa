import { NextResponse } from "next/server";
import { admin } from "@/lib/auth";
import { db } from "@/lib/db";
import { inventoryValuation } from "@/lib/inventory";

export const GET = admin(async request => {
  const query = new URL(request.url).searchParams;
  const page = Math.max(1, Number.parseInt(query.get("page") || "1") || 1);
  const size = Math.min(100, Math.max(1, Number.parseInt(query.get("pageSize") || "25") || 25));
  const search = (query.get("search") || "").trim();
  const where = search ? { OR: [{ reason: { contains: search, mode: "insensitive" as const } }, { variant: { sku: { contains: search, mode: "insensitive" as const } } }, { variant: { product: { title: { contains: search, mode: "insensitive" as const } } } }] } : {};
  const [movements, total, valuation] = await Promise.all([
    db.stockMovement.findMany({ where, include: { variant: { include: { product: true } } }, orderBy: { createdAt: "desc" }, skip: (page - 1) * size, take: size }),
    db.stockMovement.count({ where }),
    inventoryValuation(db),
  ]);
  return NextResponse.json({ total, valuation, rows: movements.map(row => ({ id: row.id, date: row.createdAt.toISOString(), product: row.variant.product.title, sku: row.variant.sku, delta: row.delta, balance: row.balance, reason: row.reason, reference: row.reference })) });
});
