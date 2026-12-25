import { randomUUID } from "node:crypto";
import { db } from "./db";
import { reserveStock } from "./inventory";
import { completePaymentInTransaction, deliverMessages, type Tender } from "./payments/complete";
import type { TaxInvoiceSnapshot } from "./tax-invoice";
import { applyCustomCollection, customDetails } from "./custom-orders";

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
  const orders = await db.order.findMany({ where: { shiftId }, select: { id: true, total: true, discount: true, refundedAmount: true } });
  const snapshots = await db.setting.findMany({ where: { key: { in: orders.map(o => `invoice.tax.${o.id}`) } }, select: { value: true } });
  const tax = { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
  for (const row of snapshots) {
    try {
      const snapshot = JSON.parse(row.value) as TaxInvoiceSnapshot;
      for (const line of snapshot.lines) for (const key of ["taxable", "cgst", "sgst", "igst"] as const) tax[key] += line[key];
    } catch { /* An unavailable snapshot is reflected by the snapshot count. */ }
  }
  const sales = orders.reduce((sum, o) => sum + o.total, 0);
  const discounts = orders.reduce((sum, o) => sum + o.discount, 0);
  const refunds = orders.reduce((sum, o) => sum + o.refundedAmount, 0);
  const customPayments = await db.customPayment.findMany({ where: { shiftId }, include: { enquiry: { select: { name: true, message: true } } }, orderBy: { createdAt: "desc" } });
  const cashMovements = await db.posCashMovement.findMany({ where: { shiftId }, orderBy: { createdAt: "desc" } });
  const customTotal = customPayments.reduce((sum, p) => sum + p.amount, 0);
  const customCash = customPayments.filter(p => p.method === "cash").reduce((sum, p) => sum + p.amount, 0);
  const drawerNet = cashMovements.reduce((sum, m) => sum + m.amount, 0);
  return { shift, totals, sales, discounts, refunds, netSales: sales - refunds, tax, customPayments, cashMovements, customTotal, drawerNet,
    orderCount: orders.length, snapshotCount: snapshots.length, expectedCash: shift.openingCash + (totals.cash || 0) + customCash + drawerNet };
}

export async function closeShift(shiftId: string, countedCash: number) {
  nonnegative(countedCash);
  await db.$transaction(async tx => {
    const shift = await tx.posShift.updateMany({ where: { id: shiftId, closedAt: null }, data: { closedAt: new Date(), countedCash } });
    if (!shift.count) throw new Error("Shift is already closed or missing.");
    if (await tx.posDraft.count({ where: { shiftId } })) throw new Error("Resume or discard held bills before closing the shift.");
  });
  return shiftReport(shiftId);
}

export async function collectCustomPayment(input: { shiftId: string; enquiryId: string; key: string; amount: number; method: string; reference?: string }) {
  return db.$transaction(async tx => {
    const prior = await tx.customPayment.findUnique({ where: { key: input.key } });
    if (prior) {
      if (prior.shiftId !== input.shiftId || prior.enquiryId !== input.enquiryId || prior.amount !== input.amount || prior.method !== input.method)
        throw new Error("This collection reference was already used.");
      return prior;
    }
    const shift = await tx.posShift.updateMany({ where: { id: input.shiftId, closedAt: null }, data: { lastActivityAt: new Date() } });
    if (!shift.count) throw new Error("Open a shift before collecting payment.");
    const enquiry = await tx.enquiry.findFirstOrThrow({ where: { id: input.enquiryId, occasion: "CUSTOM_ORDER" } });
    const details = customDetails.parse(JSON.parse(enquiry.notes));
    const updated = applyCustomCollection(details, input.amount);
    const saved = await tx.enquiry.updateMany({ where: { id: enquiry.id, notes: enquiry.notes },
      data: { notes: JSON.stringify(updated), status: updated.stage } });
    if (!saved.count) throw new Error("The custom order changed. Refresh and try again.");
    return tx.customPayment.create({ data: { ...input } });
  }, { maxWait: 15000, timeout: 15000 });
}

export async function recordCashMovement(shiftId: string, key: string, amount: number, reason: string) {
  if (!Number.isSafeInteger(amount) || amount === 0) throw new Error("Enter a nonzero cash amount.");
  return db.$transaction(async tx => {
    const existing = await tx.posCashMovement.findUnique({ where: { key } });
    if (existing) {
      if (existing.shiftId !== shiftId || existing.amount !== amount || existing.reason !== reason) throw new Error("This movement reference was already used.");
      return existing;
    }
    const shift = await tx.posShift.updateMany({ where: { id: shiftId, closedAt: null }, data: { lastActivityAt: new Date() } });
    if (!shift.count) throw new Error("Open a shift before recording cash.");
    return tx.posCashMovement.create({ data: { shiftId, key, amount, reason } });
  }, { maxWait: 15000, timeout: 15000 });
}

export async function createPosSale(input: {
  shiftId: string; saleKey: string; customer?: string; phone?: string; customerId?: string; billDiscount?: number;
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
        customer: input.customer || "Walk-in", phone: input.phone || "", userId: input.customerId || undefined, address: "In store",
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
  return db.$transaction(async tx => {
    const shift = await tx.posShift.updateMany({ where: { id: shiftId, closedAt: null }, data: { lastActivityAt: new Date() } });
    if (!shift.count) throw new Error("Open a shift before holding a bill.");
    return tx.posDraft.create({ data: { shiftId, label, data } });
  });
}
