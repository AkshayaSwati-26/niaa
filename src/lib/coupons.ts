import { z } from "zod";
import { db } from "./db";

export const couponSchema = z.object({
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9_-]{3,32}$/),
  kind: z.enum(["percent", "fixed"]),
  value: z.number().int().positive(),
  minimum: z.number().int().min(0),
  active: z.boolean(),
  expires: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
}).refine(c => c.kind !== "percent" || c.value <= 100, "Percentage cannot exceed 100.");
export type Coupon = z.infer<typeof couponSchema>;
const listSchema = z.array(couponSchema).max(200).refine(rows => new Set(rows.map(c => c.code)).size === rows.length, "Codes must be unique.");
export const couponListSchema = listSchema;

export async function readCoupons(): Promise<Coupon[]> {
  const row = await db.setting.findUnique({ where: { key: "coupons.catalog" } });
  if (!row) return [];
  try { const result = listSchema.safeParse(JSON.parse(row.value)); return result.success ? result.data : []; } catch { return []; }
}
export function calculateCoupon(coupons: Coupon[], code: string, subtotal: number, today = new Date().toISOString().slice(0, 10)) {
  const coupon = coupons.find(c => c.code === code.trim().toUpperCase() && c.active);
  if (!coupon || (coupon.expires && coupon.expires < today) || subtotal < coupon.minimum) throw new Error("This coupon is unavailable for this order.");
  return Math.min(subtotal, coupon.kind === "percent" ? Math.floor(subtotal * coupon.value / 100) : coupon.value);
}
