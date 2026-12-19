"use server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { moveStock } from "@/lib/inventory";
import { nextInvoiceNumber } from "@/lib/invoiceSequence";
import { quotePosReturn, type ReturnEntry } from "@/lib/pos-returns";
import { creditTaxSnapshot, type TaxInvoiceSnapshot } from "@/lib/tax-invoice";

export async function recordPosReturn(orderId: string, reason: string, restock: boolean, refundConfirmed: boolean, items: { id: string; qty: number }[]) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "orders:refund")) throw new Error("Refund access required.");
  const note = z.string().trim().min(3).max(500).parse(reason);
  const requested = z.array(z.object({ id: z.string(), qty: z.number().int().positive() })).min(1).parse(items);
  if (!refundConfirmed) throw new Error("Confirm that the refund was completed before recording it.");
  const result = await db.$transaction(async tx => {
    const order = await tx.order.findFirst({ where: { id: orderId, channel: "POS", status: "PAID" }, include: { items: true } });
    if (!order) throw new Error("This sale cannot be returned.");
    const key = `pos.return.${orderId}`;
    const stored = await tx.setting.findUnique({ where: { key } });
    const history: ReturnEntry[] = stored ? JSON.parse(stored.value).entries || [] : [];
    const quote = quotePosReturn(order, history, requested);
    const claimed = await tx.order.updateMany({ where: { id: orderId, status: "PAID", refundedAmount: order.refundedAmount }, data: { ...(quote.complete ? { status: "CANCELLED" } : {}), refundedAmount: { increment: quote.amount } } });
    if (!claimed.count) throw new Error("This sale has already been returned.");
    const creditNote = await nextInvoiceNumber(tx, "CN");
    const original = await tx.setting.findUnique({ where: { key: `invoice.tax.${orderId}` } });
    const snapshot = original ? creditTaxSnapshot(JSON.parse(original.value) as TaxInvoiceSnapshot, requested, quote.complete, quote.amount, new Date()) : null;
    await tx.setting.create({ data: { key: `invoice.credit.${creditNote}`, value: JSON.stringify({ orderId, originalInvoice: order.invoiceNumber, originalDate: original ? (JSON.parse(original.value) as TaxInvoiceSnapshot).issuedAt : null, snapshot }) } });
    await tx.payment.create({ data: { orderId, provider: "pos_return", method: "refund", amount: quote.amount, reference: creditNote, status: "REFUNDED", verifiedBy: staff.id, verifiedAt: new Date() } });
    if (restock) for (const requestedItem of requested) {
      const item = order.items.find(i => i.id === requestedItem.id)!;
      const variant = await tx.variant.findUnique({ where: { id: item.variantId }, include: { product: true } });
      if (variant && !variant.product.madeToOrder) await moveStock(tx, { variantId: variant.id, delta: requestedItem.qty, reason: "RETURN", reference: creditNote, staffId: staff.id });
    }
    const entry: ReturnEntry = { creditNote, amount: quote.amount, items: requested, reason: note, restock, staffId: staff.id, createdAt: new Date().toISOString() };
    const value = JSON.stringify({ entries: [...history, entry] });
    await tx.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
    return { creditNote, number: order.number, amount: quote.amount };
  }, { maxWait: 15000, timeout: 15000 });
  revalidatePath("/admin/returns");
  revalidatePath("/admin/reports");
  return result;
}
