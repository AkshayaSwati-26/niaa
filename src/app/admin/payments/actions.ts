"use server";
import { revalidatePath } from "next/cache";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { paymentSettingsSchema } from "@/lib/payment-settings";
import { completePayment } from "@/lib/payments/complete";

export async function savePaymentSettings(input: unknown) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "settings:payments")) throw new Error("Payment settings access required.");
  const settings = paymentSettingsSchema.parse(input);
  const value = JSON.stringify(settings);
  await db.setting.upsert({ where: { key: "payments.config" }, create: { key: "payments.config", value }, update: { value } });
  revalidatePath("/admin/payments");
}

export async function reviewPayment(orderId: string, accept: boolean) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "orders:manage")) throw new Error("Order management access required.");
  const order = await db.order.findFirst({ where: { id: orderId, status: "PAYMENT_SUBMITTED" }, include: { payments: { where: { status: "SUBMITTED", method: "upi" }, orderBy: { createdAt: "desc" } } } });
  const payment = order?.payments[0];
  if (!order || !payment || !payment.reference) throw new Error("Submitted payment not found.");
  if (accept) {
    await completePayment({ orderId, provider: payment.provider, method: payment.method, reference: payment.reference, amount: payment.amount, verifiedBy: staff.id });
  } else {
    await db.$transaction(async tx => {
      const changed = await tx.order.updateMany({ where: { id: orderId, status: "PAYMENT_SUBMITTED" }, data: { status: "PENDING_PAYMENT" } });
      if (!changed.count) throw new Error("Order has already been reviewed.");
      await tx.payment.update({ where: { id: payment.id }, data: { status: "REJECTED", verifiedBy: staff.id, verifiedAt: new Date() } });
    });
  }
  revalidatePath("/admin/payments");
}
