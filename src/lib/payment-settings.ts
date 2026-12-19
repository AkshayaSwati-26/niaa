import { z } from "zod";
import { db } from "./db";
import type { PaymentSettings } from "./payments/providers";

export const paymentSettingsSchema = z.object({
  upiEnabled: z.boolean(), upiId: z.string().max(100), payeeName: z.string().max(100),
  upiHoldMinutes: z.number().int().min(5).max(120), upiUseTr: z.boolean(),
  codEnabled: z.boolean(), codFee: z.number().int().min(0), codMax: z.number().int().min(0),
  payAtStoreEnabled: z.boolean(), razorpayEnabled: z.boolean(),
}).refine(s => !s.upiEnabled || (/^[\w.-]+@[\w.-]+$/.test(s.upiId) && !!s.payeeName.trim()), "Enter a valid UPI ID and payee name.");
export const defaultPaymentSettings: PaymentSettings = {
  upiEnabled: false, upiId: "", payeeName: "", upiHoldMinutes: 30, upiUseTr: false,
  codEnabled: false, codFee: 0, codMax: 0, payAtStoreEnabled: false, razorpayEnabled: false,
};
export async function readPaymentSettings(): Promise<PaymentSettings> {
  const row = await db.setting.findUnique({ where: { key: "payments.config" } });
  if (!row) return defaultPaymentSettings;
  try {
    const parsed = paymentSettingsSchema.safeParse(JSON.parse(row.value));
    return parsed.success ? parsed.data : defaultPaymentSettings;
  } catch { return defaultPaymentSettings; }
}
