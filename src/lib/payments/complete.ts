import type { Prisma } from "@prisma/client";
import { db } from "../db";
import { moveStock } from "../inventory";
import { nextInvoiceNumber } from "../invoiceSequence";
import { deliverOutbox } from "../outbox";
import { saveTaxInvoice } from "../tax-invoice";

export type Tender = { provider: string; method: string; reference?: string; amount: number; verifiedBy?: string };

/** Use the caller's transaction for a sale that must be completed atomically. */
export async function completePaymentInTransaction(tx: Prisma.TransactionClient, orderId: string, tenders: Tender[]) {
  const order = await tx.order.findUniqueOrThrow({ where: { id: orderId }, include: { items: true } });
  if (!tenders.length || tenders.some(t => !Number.isSafeInteger(t.amount) || t.amount <= 0) || tenders.reduce((sum, t) => sum + t.amount, 0) !== order.total) throw new Error("Payment amounts must match the order total.");
  const claimed = await tx.order.updateMany({ where: { id: order.id, status: { in: ["PENDING", "PENDING_PAYMENT", "PAYMENT_SUBMITTED", "EXPIRED", "AWAITING_COLLECTION"] } }, data: { status: "PAID", balanceDue: 0, paymentMethod: tenders.length > 1 ? "split" : tenders[0].method } });
  if (!claimed.count) return { order, fresh: false, messages: [] as string[] };
  const holds = await tx.stockReservation.findMany({ where: { orderId: order.id } });
  if (holds.length) {
    for (const hold of holds) {
      if (hold.status === "RELEASED") await moveStock(tx, { variantId: hold.variantId, delta: -hold.qty, reason: "LATE_SALE", reference: order.id });
      await tx.stockReservation.update({ where: { id: hold.id }, data: { status: "COMMITTED" } });
    }
  } else {
    for (const item of order.items) {
      const variant = await tx.variant.findUnique({ where: { id: item.variantId }, include: { product: true } });
      if (variant && !variant.product.madeToOrder) await moveStock(tx, { variantId: variant.id, delta: -item.qty, reason: "SALE", reference: order.id });
    }
  }
  for (const tender of tenders) {
    const submitted = tender.reference ? await tx.payment.findUnique({ where: { provider_reference: { provider: tender.provider, reference: tender.reference } } }) : null;
    if (submitted && submitted.orderId === order.id && submitted.status === "SUBMITTED") {
      await tx.payment.update({ where: { id: submitted.id }, data: { ...tender, status: "VERIFIED", verifiedAt: new Date() } });
    } else {
      await tx.payment.create({ data: { ...tender, orderId: order.id, status: "VERIFIED", verifiedAt: new Date() } });
    }
  }
  const invoiceNumber = order.invoiceNumber || await nextInvoiceNumber(tx, "INV");
  await saveTaxInvoice(tx, order);
  const saved = await tx.order.update({ where: { id: order.id }, data: { invoiceNumber }, include: { items: true } });
  const messages: string[] = [];
  if (order.email) {
    const message = await tx.outbox.create({ data: { dedupeKey: `paid:${order.id}:customer`, recipient: order.email, subject: `Niaa Boutique: order ${order.number} confirmed`, text: `Thank you, ${order.customer}. Your order ${order.number} is confirmed. Invoice ${invoiceNumber}.` } });
    messages.push(message.id);
  }
  if (process.env.OWNER_EMAIL) {
    const message = await tx.outbox.create({ data: { dedupeKey: `paid:${order.id}:owner`, recipient: process.env.OWNER_EMAIL, subject: `New paid order ${order.number}`, text: `${order.customer}, order ${order.number}, amount Rs. ${order.total}.` } });
    messages.push(message.id);
  }
  return { order: saved, fresh: true, messages };
}

export async function deliverMessages(messages: string[]) {
  await Promise.all(messages.map(deliverOutbox));
}

export async function completePayment(input: { orderId: string; provider: string; method: string; reference: string; amount: number; verifiedBy?: string }) {
  const { orderId, ...tender } = input;
  const result = await db.$transaction(tx => completePaymentInTransaction(tx, orderId, [tender]), { maxWait: 15000, timeout: 15000 });
  if (result.fresh) await deliverMessages(result.messages);
  return result;
}
