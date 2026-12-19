"use server";

import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { openShift, closeShift, shiftReport, createPosSale, holdBill } from "@/lib/pos";
import { z } from "zod";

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
  return db.variant.findMany({ where: { product: { active: true }, ...(q ? { OR: [
    { sku: { contains: q, mode: "insensitive" } }, { barcode: { equals: q } }, { product: { title: { contains: q, mode: "insensitive" } } },
  ] } : {}) }, select: { id: true, sku: true, size: true, stock: true, barcode: true, product: { select: { title: true, price: true, madeToOrder: true } } }, take: 30, orderBy: { sku: "asc" } });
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
  buyerGstin: z.string().trim().toUpperCase().regex(/^\d{2}[A-Z0-9]{13}$/).optional(),
  supplyCode: z.string().regex(/^\d{2}$/).optional(), supplyName: z.string().trim().min(2).max(60).optional(),
  billDiscount: z.number().int().min(0).optional(), lines: z.array(z.object({ variantId: z.string(), qty: z.number().int().min(1).max(100), discount: z.number().int().min(0).optional() })).min(1).max(100),
  tenders: z.array(z.object({ provider: z.enum(["cash", "upi_qr", "card", "store_credit"]), method: z.enum(["cash", "upi", "card", "store_credit"]), reference: z.string().max(100).optional(), amount: z.number().int().positive() })).min(1).max(10),
});

export async function submitRegisterSale(input: z.input<typeof saleSchema>) {
  const data = saleSchema.parse(input);
  const { staff } = await ownShift(data.shiftId);
  return createPosSale({ ...data, tenders: data.tenders.map(t => ({ ...t, verifiedBy: staff.id })) });
}

export async function saveRegisterBill(shiftId: string, label: string, lines: { variantId: string; qty: number }[]) {
  await ownShift(shiftId);
  return holdBill(shiftId, label.slice(0, 100), { lines });
}

export async function resumeRegisterBill(shiftId: string, draftId: string) {
  await ownShift(shiftId);
  const draft = await db.posDraft.findFirstOrThrow({ where: { id: draftId, shiftId } });
  const data = z.object({ lines: z.array(z.object({ variantId: z.string(), qty: z.number().int().positive() })) }).parse(draft.data);
  const variants = await db.variant.findMany({ where: { id: { in: data.lines.map(line => line.variantId) } }, select: { id: true, sku: true, size: true, stock: true, barcode: true, product: { select: { title: true, price: true, madeToOrder: true } } } });
  const lines = data.lines.map(line => {
    const variant = variants.find(item => item.id === line.variantId);
    if (!variant) throw new Error("A held item is no longer available.");
    return { variant, qty: line.qty };
  });
  await db.posDraft.delete({ where: { id: draftId } });
  return lines;
}

export async function registerReport(shiftId: string) {
  await ownShift(shiftId);
  return shiftReport(shiftId);
}
