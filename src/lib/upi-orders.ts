import type { Prisma } from "@prisma/client";
import type { PaymentSettings } from "./payments/providers";
import { upiPaymentLink } from "./payments/upi";

export type UpiOrderInstructions = { vpa: string; payee: string; useTr: boolean; expiresAt: string };
export function makeUpiInstructions(settings: PaymentSettings, total: number, number: string, now = new Date()): UpiOrderInstructions {
  if (!settings.upiEnabled) throw new Error("UPI is not available.");
  upiPaymentLink({ vpa: settings.upiId, payee: settings.payeeName, amountPaise: total * 100, orderNumber: number, useTransactionReference: settings.upiUseTr });
  return { vpa: settings.upiId, payee: settings.payeeName, useTr: settings.upiUseTr, expiresAt: new Date(now.getTime() + settings.upiHoldMinutes * 60000).toISOString() };
}
export async function saveUpiInstructions(tx: Prisma.TransactionClient, orderId: string, instructions: UpiOrderInstructions) {
  await tx.setting.create({ data: { key: `upi.order.${orderId}`, value: JSON.stringify(instructions) } });
}
