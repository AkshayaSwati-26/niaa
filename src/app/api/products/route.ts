import { NextResponse } from "next/server";
const cachedJson = (body: unknown) => NextResponse.json(body, { headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300" } });
import { db } from "@/lib/db";

function numberParam(params: URLSearchParams, key: string) {
  const value = params.get(key);
  if (value === null || value === "") return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseProduct(product: any) {
  let images: string[] = [], details: Record<string, string> = {}, colours: string[] = [];
  try { images = JSON.parse(product.images || "[]"); } catch {}
  try { details = JSON.parse(product.details || "{}"); } catch {}
  try { colours = JSON.parse(product.colours || "[]"); } catch {}
  return { ...product, images, details, colours };
}

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const category = params.get("category") || undefined;
  const query = params.get("q")?.trim() || undefined;
  const minPrice = numberParam(params, "minPrice");
  const maxPrice = numberParam(params, "maxPrice");
  const limit = Math.min(48, Math.max(1, numberParam(params, "limit") ?? 48));
  const offset = Math.max(0, numberParam(params, "offset") ?? 0);
  const fabric = params.get("fabric") || undefined;
  const work = params.get("work") || undefined;
  const occasion = params.get("occasion") || undefined;
  const availability = params.get("availability");
  const badge = params.get("badge");
  const where: any = {
    active: true,
    ...(category ? { category } : {}),
    ...(query ? { title: { contains: query, mode: "insensitive" } } : {}),
    ...(minPrice !== undefined || maxPrice !== undefined ? { price: { ...(minPrice !== undefined ? { gte: minPrice } : {}), ...(maxPrice !== undefined ? { lte: maxPrice } : {}) } } : {}),
    ...(fabric ? { fabric: { contains: fabric, mode: "insensitive" } } : {}),
    ...(work ? { work: { contains: work, mode: "insensitive" } } : {}),
    ...(occasion ? { occasion: { contains: occasion, mode: "insensitive" } } : {}),
    ...(availability === "made-to-order" ? { madeToOrder: true } : availability === "ready-to-ship" ? { madeToOrder: false } : {}),
  };
  const sort = params.get("sort");
  const orderBy = sort === "price_asc" ? { price: "asc" as const }
    : sort === "price_desc" ? { price: "desc" as const }
    : sort === "new" ? { createdAt: "desc" as const }
    : sort === "best-selling" ? [{ bestSeller: "desc" as const }, { createdAt: "desc" as const }]
    : { createdAt: "desc" as const };
  if (badge === "best") {
    const marked = await db.product.findMany({ where: { ...where, bestSeller: true }, include: { variants: true }, orderBy: { createdAt: "desc" }, take: 48 });
    if (marked.length) return cachedJson({ items: marked.slice(offset, offset + limit).map(parseProduct), total: marked.length });
    const sales = await db.orderItem.groupBy({ by: ["variantId"], _sum: { qty: true }, orderBy: { _sum: { qty: "desc" } }, take: 96 });
    if (sales.length) {
      const variants = await db.variant.findMany({ where: { id: { in: sales.map((sale) => sale.variantId) } }, select: { id: true, productId: true } });
      const ranking = new Map<string, number>();
      for (const sale of sales) { const variant = variants.find((item) => item.id === sale.variantId); if (variant) ranking.set(variant.productId, (ranking.get(variant.productId) || 0) + (sale._sum.qty || 0)); }
      const products = await db.product.findMany({ where: { ...where, id: { in: [...ranking.keys()] } }, include: { variants: true }, take: 96 });
      products.sort((a, b) => (ranking.get(b.id) || 0) - (ranking.get(a.id) || 0) || b.createdAt.getTime() - a.createdAt.getTime());
      if (products.length) return cachedJson({ items: products.slice(offset, offset + limit).map(parseProduct), total: products.length });
    }
  }
  const [total, items] = await db.$transaction([
    db.product.count({ where }),
    db.product.findMany({ where, include: { variants: true }, orderBy, skip: offset, take: limit }),
  ]);
  return cachedJson({ items: items.map(parseProduct), total });
}
