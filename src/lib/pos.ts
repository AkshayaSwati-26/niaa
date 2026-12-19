import { randomUUID } from "node:crypto";
import { db } from "./db";
import { reserveStock } from "./inventory";
import { completePaymentInTransaction, deliverMessages, type Tender } from "./payments/complete";

function nonnegative(value: number) {
  if (!Number.isSafeInteger(value) || value < 0) throw new Error("Enter a nonnegative whole rupee amount.");
  return value;
}

export async function openShift(staffId: string, openingCash: number) {
  return db.posShift.create({ data: { staffId, openingCash: nonnegative(openingCash) } });
}

export async function shiftReport(shiftId: string) {
  const shift = await db.posShift.findUniqueOrThrow({ where: { id: shiftId } });
  const payments = await db.payment.groupBy({ by: ["method"], where: { status: "VERIFIED", order: { shiftId } }, _sum: { amount: true } });
  const totals = Object.fromEntries(payments.map(p => [p.method, p._sum.amount || 0]));
  return { shift, totals, expectedCash: shift.openingCash + (totals.cash || 0) };
}

export async function closeShift(shiftId: string, countedCash: number) {
  nonnegative(countedCash);
  const shift = await db.posShift.updateMany({ where: { id: shiftId, closedAt: null }, data: { closedAt: new Date(), countedCash } });
  if (!shift.count) throw new Error("Shift is already closed or missing.");
  return shiftReport(shiftId);
}

export async function createPosSale(input: {
  shiftId: string; saleKey: string; customer?: string; phone?: string; billDiscount?: number;
  buyerGstin?: string; supplyCode?: string; supplyName?: string;
  lines: { variantId: string; qty: number; discount?: number }[]; tenders: Tender[];
}) {
  if (!input.saleKey || !input.lines.length) throw new Error("A sale key and at least one item are required.");
  const existing = await db.order.findUnique({ where: { saleKey: input.saleKey } });
  if (existing) return existing;
  let result;
  try {
    result = await db.$transaction(async tx => {
      // Updating the shift row serializes sales with closing the shift.
      const shift = await tx.posShift.updateMany({ where: { id: input.shiftId, closedAt: null }, data: { lastActivityAt: new Date() } });
      if (!shift.count) throw new Error("Open a shift before billing.");
      const lines: { variantId: string; title: string; size: string; price: number; qty: number; discount: number }[] = [];
      for (const line of input.lines) {
        if (!Number.isSafeInteger(line.qty) || line.qty <= 0) throw new Error("Invalid quantity.");
        const variant = await tx.variant.findUniqueOrThrow({ where: { id: line.variantId }, include: { product: true } });
        if (!variant.product.active) throw new Error("Product is archived.");
        const discount = nonnegative(line.discount || 0);
        if (discount > variant.product.price * line.qty) throw new Error("Line discount exceeds its value.");
        lines.push({ variantId: variant.id, title: variant.product.title, size: variant.size, price: variant.product.price, qty: line.qty, discount });
      }
      const subtotal = lines.reduce((sum, l) => sum + l.price * l.qty, 0);
      const lineDiscount = lines.reduce((sum, l) => sum + l.discount, 0);
      const discount = lineDiscount + nonnegative(input.billDiscount || 0);
      if (discount >= subtotal) throw new Error("Discount must be less than the bill value.");
      const order = await tx.order.create({ data: {
        number: `POS-${randomUUID()}`, saleKey: input.saleKey, shiftId: input.shiftId, channel: "POS",
        customer: input.customer || "Walk-in", phone: input.phone || "", address: "In store",
        subtotal, discount, total: subtotal - discount, balanceDue: subtotal - discount, status: "PENDING_PAYMENT",
        placeOfSupply: input.supplyCode && input.supplyName ? `${input.supplyCode}|${input.supplyName}` : undefined, items: { create: lines },
      } });
      if (input.buyerGstin) await tx.setting.create({ data: { key: `invoice.details.${order.id}`, value: JSON.stringify({ buyerGstin: input.buyerGstin }) } });
      await reserveStock(tx, order.id, lines, new Date());
      return completePaymentInTransaction(tx, order.id, input.tenders);
    }, { maxWait: 15000, timeout: 15000 });
  } catch (error) {
    const saved = await db.order.findUnique({ where: { saleKey: input.saleKey } });
    if (saved) return saved;
    throw error;
  }
  await deliverMessages(result.messages);
  return result.order;
}

export async function holdBill(shiftId: string, label: string, data: import("@prisma/client").Prisma.InputJsonValue) {
  const shift = await db.posShift.findFirst({ where: { id: shiftId, closedAt: null } });
  if (!shift) throw new Error("Open a shift before holding a bill.");
  return db.posDraft.create({ data: { shiftId, label, data } });
}
