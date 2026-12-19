"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { moveStock } from "@/lib/inventory";
import { nextInvoiceNumber } from "@/lib/invoiceSequence";

export async function recordPosReturn(orderId: string, reason: string, restock: boolean, refundConfirmed: boolean) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "orders:refund")) throw new Error("Refund access required.");
  const note = z.string().trim().min(3).max(500).parse(reason);
  if (!refundConfirmed) throw new Error("Confirm that the refund was completed before recording it.");
  const result = await db.$transaction(async tx => {
    const order = await tx.order.findFirst({ where: { id: orderId, channel: "POS", status: "PAID", refundedAmount: 0 }, include: { items: true } });
    if (!order) throw new Error("This sale cannot be returned.");
    const claimed = await tx.order.updateMany({ where: { id: orderId, status: "PAID", refundedAmount: 0 }, data: { status: "CANCELLED", refundedAmount: order.total } });
    if (!claimed.count) throw new Error("This sale has already been returned.");
    const creditNote = await nextInvoiceNumber(tx, "CN");
    await tx.payment.create({ data: { orderId, provider: "pos_return", method: "refund", amount: order.total, reference: creditNote, status: "REFUNDED", verifiedBy: staff.id, verifiedAt: new Date() } });
    if (restock) for (const item of order.items) {
      const variant = await tx.variant.findUnique({ where: { id: item.variantId }, include: { product: true } });
      if (variant && !variant.product.madeToOrder) await moveStock(tx, { variantId: variant.id, delta: item.qty, reason: "RETURN", reference: creditNote, staffId: staff.id });
    }
    const key = `pos.return.${orderId}`;
    await tx.setting.create({ data: { key, value: JSON.stringify({ reason: note, restock, creditNote, staffId: staff.id }) } });
    return { creditNote, number: order.number, amount: order.total };
  }, { maxWait: 15000, timeout: 15000 });
  revalidatePath("/admin/returns");
  revalidatePath("/admin/reports");
  return result;
}
