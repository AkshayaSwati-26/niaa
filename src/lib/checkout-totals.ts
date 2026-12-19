import type { PaymentSettings } from "./payments/providers";
export type CheckoutMethod = "upi_qr" | "razorpay" | "cod" | "pay_at_store";
export function checkoutTotals(subtotal: number, discount: number, method: CheckoutMethod, settings: PaymentSettings, env: Record<string, string | undefined> = process.env) {
  const threshold = Number(env.FREE_SHIPPING_ABOVE || 5000), flat = Number(env.FLAT_SHIPPING || 99);
  if (![subtotal, discount, threshold, flat, settings.codFee].every(n => Number.isSafeInteger(n) && n >= 0)) throw new Error("Invalid checkout amounts.");
  const delivery = method === "pay_at_store" || subtotal >= threshold ? 0 : flat;
  const collectionFee = method === "cod" ? settings.codFee : 0;
  const shipping = delivery + collectionFee, total = subtotal + shipping - discount;
  if (total <= 0 || discount > subtotal) throw new Error("Invalid order total.");
  if (method === "cod" && settings.codMax > 0 && total > settings.codMax) throw new Error("Order exceeds the cash on delivery limit.");
  return { delivery, collectionFee, shipping, total, subtotal, discount };
}
