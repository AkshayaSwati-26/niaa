import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { calculateCoupon, readCoupons } from "@/lib/coupons";
import { readPaymentSettings } from "@/lib/payment-settings";
import { checkoutTotals } from "@/lib/checkout-totals";
const input = z.object({
  method: z.enum(["upi_qr", "razorpay", "cod", "pay_at_store"]), coupon: z.string().max(32).optional(),
  items: z.array(z.object({ variantId: z.string(), qty: z.number().int().min(1).max(10) })).min(1).max(100),
});
export async function POST(request: Request) {
  const parsed = input.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Check your cart." }, { status: 400 });
  const variants = await db.variant.findMany({ where: { id: { in: parsed.data.items.map(i => i.variantId) }, product: { active: true } }, select: { id: true, product: { select: { price: true } } } });
  if (parsed.data.items.some(i => !variants.some(v => v.id === i.variantId))) return NextResponse.json({ error: "An item is unavailable." }, { status: 409 });
  const subtotal = parsed.data.items.reduce((sum, item) => sum + variants.find(v => v.id === item.variantId)!.product.price * item.qty, 0);
  try {
    const [settings, coupons] = await Promise.all([readPaymentSettings(), parsed.data.coupon ? readCoupons() : Promise.resolve([])]);
    const discount = parsed.data.coupon ? calculateCoupon(coupons, parsed.data.coupon, subtotal) : 0;
    return NextResponse.json(checkoutTotals(subtotal, discount, parsed.data.method, settings));
  } catch (error) { return NextResponse.json({ error: error instanceof Error ? error.message : "Could not calculate total." }, { status: 400 }); }
}
