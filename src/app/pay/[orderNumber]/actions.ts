"use server";
import { z } from "zod";
import { userId } from "@/lib/auth";
import { db } from "@/lib/db";
import { validUtr } from "@/lib/payments/upi";
import type { UpiOrderInstructions } from "@/lib/upi-orders";

export async function submitUpiReference(orderNumber: string, reference: string) {
  const customer = userId();
  if (!customer) throw new Error("Sign in to continue.");
  const utr = z.string().trim().parse(reference);
  if (!validUtr(utr)) throw new Error("Enter the 12-digit UPI reference.");
  await db.$transaction(async tx => {
    const order = await tx.order.findFirst({ where: { number: orderNumber, userId: customer, status: "PENDING_PAYMENT" } });
    if (!order) throw new Error("This order is unavailable for payment submission.");
    const record = await tx.setting.findUniqueOrThrow({ where: { key: `upi.order.${order.id}` } });
    const instructions = JSON.parse(record.value) as UpiOrderInstructions;
    if (Date.parse(instructions.expiresAt) <= Date.now()) throw new Error("The payment window has expired.");
    const claimed = await tx.order.updateMany({ where: { id: order.id, status: "PENDING_PAYMENT" }, data: { status: "PAYMENT_SUBMITTED" } });
    if (!claimed.count) throw new Error("Payment has already been submitted.");
    const previous = await tx.payment.findUnique({ where: { provider_reference: { provider: "upi_qr", reference: utr } } });
    if (previous && previous.orderId === order.id && previous.status === "REJECTED") {
      await tx.payment.update({ where: { id: previous.id }, data: { status: "SUBMITTED", verifiedAt: null, verifiedBy: null } });
    } else {
      await tx.payment.create({ data: { orderId: order.id, provider: "upi_qr", method: "upi", reference: utr, amount: order.total, status: "SUBMITTED" } });
    }
  });
}
