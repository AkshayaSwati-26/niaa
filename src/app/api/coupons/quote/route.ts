import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { calculateCoupon, readCoupons } from "@/lib/coupons";
const input = z.object({ code: z.string().max(32), items: z.array(z.object({ variantId: z.string(), qty: z.number().int().min(1).max(10) })).min(1).max(100) });
export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your cart and coupon." }, { status: 400 });
  const variants = await db.variant.findMany({ where: { id: { in: parsed.data.items.map(i => i.variantId) }, product: { active: true } }, select: { id: true, product: { select: { price: true } } } });
  const subtotal = parsed.data.items.reduce((sum, item) => sum + (variants.find(v => v.id === item.variantId)?.product.price || 0) * item.qty, 0);
  try {
    const discount = calculateCoupon(await readCoupons(), parsed.data.code, subtotal);
    return NextResponse.json({ discount });
  } catch { return NextResponse.json({ error: "This coupon is unavailable for this order." }, { status: 400 }); }
}
