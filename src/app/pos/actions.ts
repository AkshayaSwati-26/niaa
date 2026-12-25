"use server";

import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { openShift, closeShift, shiftReport, createPosSale, holdBill, collectCustomPayment, recordCashMovement } from "@/lib/pos";
import { customDetails } from "@/lib/custom-orders";
import { z } from "zod";
import { calculateCoupon, readCoupons } from "@/lib/coupons";
import { makeTaxInvoice } from "@/lib/tax-invoice";
import { readPaymentSettings } from "@/lib/payment-settings";
import { upiPaymentLink, upiQrDataUrl } from "@/lib/payments/upi";
import { loadTaxInvoice } from "@/lib/invoice";

async function cashier() {
  const staff = await currentStaff();
  if (!staff || !can(staff, "pos:access")) throw new Error("Please sign in to use the register.");
  return staff;
}

export async function registerState() {
  const staff = await cashier();
  const shift = await db.posShift.findFirst({ where: { staffId: staff.id, closedAt: null }, include: { drafts: { orderBy: { createdAt: "desc" } } } });
  return shift;
}

export async function searchRegister(query: string) {
  await cashier();
  const q = query.trim().slice(0, 100);
  const variants = await db.variant.findMany({ where: { product: { active: true }, ...(q ? { OR: [
    { sku: { contains: q, mode: "insensitive" } }, { barcode: { equals: q } }, { product: { title: { contains: q, mode: "insensitive" } } }, { product: { category: { contains: q, mode: "insensitive" } } },
  ] } : {}) }, select: registerVariantSelect, take: 60, orderBy: { sku: "asc" } });
  return variants.map(serializeVariant);
}

const registerVariantSelect = {
  id: true, sku: true, size: true, stock: true, barcode: true, hsn: true, gstRate: true,
  product: { select: { id: true, title: true, price: true, madeToOrder: true, category: true, images: true, colours: true } },
} as const;

function serializeVariant<T extends { gstRate: unknown }>(variant: T) {
  return { ...variant, gstRate: variant.gstRate == null ? null : Number(variant.gstRate) };
}

export async function previewRegisterBill(input: { lines: { variantId: string; qty: number; discount?: number }[]; billDiscount?: number; coupon?: string; supplyCode?: string; supplyName?: string }) {
  await cashier();
  const variants = await db.variant.findMany({ where: { id: { in: input.lines.map(l => l.variantId) } }, include: { product: true } });
  const items = input.lines.map(line => {
    const variant = variants.find(v => v.id === line.variantId);
    if (!variant) throw new Error("An item is no longer available.");
    return { title: variant.product.title, size: variant.size, qty: line.qty, price: variant.product.price,
      hsn: variant.hsn, rate: variant.gstRate == null ? null : Number(variant.gstRate), discount: line.discount || 0 };
  });
  const subtotal = items.reduce((sum, item) => sum + item.price * item.qty, 0);
  const lineDiscount = items.reduce((sum, item) => sum + item.discount, 0);
  const couponDiscount = input.coupon ? calculateCoupon(await readCoupons(), input.coupon, subtotal - lineDiscount) : 0;
  const billDiscount = (input.billDiscount || 0) + couponDiscount;
  const discount = lineDiscount + billDiscount;
  if (discount >= subtotal && subtotal > 0) throw new Error("Discount must be less than the bill value.");
  const snapshot = makeTaxInvoice({ items, subtotal, discount, shipping: 0, issuedAt: new Date(),
    supply: input.supplyCode && input.supplyName ? { code: input.supplyCode, name: input.supplyName } :
      { code: (process.env.GSTIN || "").slice(0, 2), name: process.env.BUSINESS_GST_STATE || "" } });
  return { subtotal, discount, billDiscount, couponDiscount, snapshot };
}

export async function findRegisterCustomers(query: string) {
  await cashier();
  const q = query.trim().slice(0, 80);
  if (q.length < 2) return [];
  const users = await db.user.findMany({ where: { OR: [
    { name: { contains: q, mode: "insensitive" } }, { phone: { contains: q } },
  ] }, select: { id: true, name: true, phone: true }, take: 12 });
  return Promise.all(users.map(async user => {
    const purchases = await db.order.findMany({ where: { userId: user.id }, orderBy: { createdAt: "desc" },
      select: { number: true, total: true, createdAt: true }, take: 3 });
    return { ...user, purchases };
  }));
}

async function ownShift(id: string) {
  const staff = await cashier();
  const shift = await db.posShift.findFirst({ where: { id, staffId: staff.id, closedAt: null } });
  if (!shift) throw new Error("Open your register shift first.");
  return { staff, shift };
}

export async function startRegister(amount: number) {
  const staff = await cashier();
  return openShift(staff.id, z.number().int().min(0).parse(amount));
}

export async function finishRegister(id: string, counted: number) {
  await ownShift(id);
  return closeShift(id, z.number().int().min(0).parse(counted));
}

const saleSchema = z.object({ shiftId: z.string(), saleKey: z.string().min(1), customer: z.string().max(100).optional(), phone: z.string().max(20).optional(),
  customerId: z.string().optional(),
  coupon: z.string().max(32).optional(),
  buyerGstin: z.string().trim().toUpperCase().regex(/^\d{2}[A-Z0-9]{13}$/).optional(),
  supplyCode: z.string().regex(/^\d{2}$/).optional(), supplyName: z.string().trim().min(2).max(60).optional(),
  billDiscount: z.number().int().min(0).optional(), lines: z.array(z.object({ variantId: z.string(), qty: z.number().int().min(1).max(100), discount: z.number().int().min(0).optional() })).min(1).max(100),
  tenders: z.array(z.object({ provider: z.enum(["cash", "upi_qr", "card", "store_credit"]), method: z.enum(["cash", "upi", "card", "store_credit"]), reference: z.string().max(100).optional(), amount: z.number().int().positive() })).min(1).max(10),
});

export async function submitRegisterSale(input: z.input<typeof saleSchema>) {
  const data = saleSchema.parse(input);
  const { staff } = await ownShift(data.shiftId);
  const { coupon, ...sale } = data;
  const billDiscount = coupon ? (await previewRegisterBill({ ...sale, coupon })).billDiscount : sale.billDiscount;
  const result = await createPosSale({ ...sale, billDiscount, tenders: sale.tenders.map(t => ({ ...t, verifiedBy: staff.id })) });
  const order = await db.order.findUniqueOrThrow({ where: { id: result.id }, include: { items: true, payments: true } });
  return { order, snapshot: await loadTaxInvoice(order.id) };
}

export async function registerUpiQr(amount: number, billReference: string) {
  await cashier();
  const settings = await readPaymentSettings();
  if (!settings.upiEnabled) return null;
  const link = upiPaymentLink({ vpa: settings.upiId, payee: settings.payeeName, amountPaise: amount * 100,
    orderNumber: billReference, useTransactionReference: settings.upiUseTr });
  return upiQrDataUrl(link);
}

export async function saveRegisterBill(shiftId: string, label: string, lines: { variantId: string; qty: number; discount?: number }[],
  details?: { customer: string; phone: string; customerId?: string; billDiscount: number; coupon: string; supplyCode: string; supplyName: string; buyerGstin: string }) {
  await ownShift(shiftId);
  return holdBill(shiftId, label.slice(0, 100), { lines, ...(details ? { details } : {}) });
}

export async function resumeRegisterBill(shiftId: string, draftId: string) {
  await ownShift(shiftId);
  const draft = await db.posDraft.findFirstOrThrow({ where: { id: draftId, shiftId } });
  const data = z.object({ lines: z.array(z.object({ variantId: z.string(), qty: z.number().int().positive(), discount: z.number().int().min(0).optional() })),
    details: z.object({ customer: z.string(), phone: z.string(), customerId: z.string().optional(), billDiscount: z.number().int().min(0), coupon: z.string(),
      supplyCode: z.string(), supplyName: z.string(), buyerGstin: z.string() }).optional() }).parse(draft.data);
  const variants = await db.variant.findMany({ where: { id: { in: data.lines.map(line => line.variantId) } }, select: registerVariantSelect });
  const lines = data.lines.map(line => {
    const variant = variants.find(item => item.id === line.variantId);
    if (!variant) throw new Error("A held item is no longer available.");
    return { variant: serializeVariant(variant), qty: line.qty, discount: line.discount || 0 };
  });
  await db.posDraft.delete({ where: { id: draftId } });
  return { lines, details: data.details };
}

export async function registerReport(shiftId: string) {
  await ownShift(shiftId);
  return shiftReport(shiftId);
}

export async function discardRegisterBill(shiftId: string, draftId: string) {
  await ownShift(shiftId);
  const deleted = await db.posDraft.deleteMany({ where: { id: draftId, shiftId } });
  if (!deleted.count) throw new Error("Held bill no longer exists.");
}

export async function registerCustomOrders() {
  await cashier();
  const rows = await db.enquiry.findMany({ where: { occasion: "CUSTOM_ORDER" }, orderBy: { createdAt: "desc" }, take: 250 });
  return rows.flatMap(row => {
    try {
      const details = customDetails.parse(JSON.parse(row.notes));
      return details.quote > details.advance ? [{ id: row.id, name: row.name, details }] : [];
    } catch { return []; }
  });
}

export async function collectRegisterCustom(input: { shiftId: string; enquiryId: string; key: string; amount: number; method: "cash" | "upi" | "card"; reference?: string }) {
  const data = z.object({ shiftId: z.string(), enquiryId: z.string(), key: z.string().min(1),
    amount: z.number().int().positive(), method: z.enum(["cash", "upi", "card"]), reference: z.string().trim().max(100).optional()
  }).parse(input);
  await ownShift(data.shiftId);
  if (data.method !== "cash" && !data.reference) throw new Error("Enter a payment reference.");
  const result = await collectCustomPayment(data);
  return { id: result.id };
}

export async function registerCashMovement(shiftId: string, key: string, amount: number, reason: string) {
  await ownShift(shiftId);
  const data = z.object({ key: z.string().min(1), amount: z.number().int().min(-1000000).max(1000000),
    reason: z.string().trim().min(3).max(200) }).parse({ key, amount, reason });
  const result = await recordCashMovement(shiftId, data.key, data.amount, data.reason);
  return { id: result.id };
}
