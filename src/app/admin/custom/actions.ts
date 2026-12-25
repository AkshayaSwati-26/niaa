"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { revalidatePath } from "next/cache";
import { customDetails } from "@/lib/custom-orders";

const details = customDetails;
const input = z.object({ id: z.string().optional(), name: z.string().min(2).max(100), phone: z.string().min(8).max(20), details });
export type CustomInput = z.input<typeof input>;

async function allowed() {
  const staff = await currentStaff();
  if (!staff || !can(staff, "enquiries:manage")) throw new Error("Please sign in to manage custom orders.");
}
export async function listCustomOrders() {
  await allowed();
  const rows = await db.enquiry.findMany({ where: { occasion: "CUSTOM_ORDER" }, orderBy: { createdAt: "desc" }, take: 250,
    include: { customPayments: { select: { id: true }, take: 1 } } });
  return rows.flatMap(row => {
    try { const parsed = details.safeParse(JSON.parse(row.notes)); return parsed.success ? [{ id: row.id, name: row.name, phone: row.phone, details: parsed.data, hasCollections: !!row.customPayments.length }] : []; } catch { return []; }
  });
}
export async function saveCustomOrder(body: CustomInput) {
  await allowed();
  const data = input.parse(body);
  const fields = { name: data.name, phone: data.phone, occasion: "CUSTOM_ORDER", status: data.details.stage, message: data.details.title, notes: JSON.stringify(data.details), teamNote: data.details.customerNote, referenceUrl: data.details.reference };
  if (data.id) {
    const existing = await db.enquiry.findFirstOrThrow({ where: { id: data.id, occasion: "CUSTOM_ORDER" }, include: { customPayments: { select: { id: true }, take: 1 } } });
    const old = details.parse(JSON.parse(existing.notes));
    if (existing.customPayments.length && old.advance !== data.details.advance) throw new Error("Collected payments cannot be edited here. Refresh the order.");
    const saved = await db.enquiry.updateMany({ where: { id: data.id, notes: existing.notes }, data: fields });
    if (!saved.count) throw new Error("This order changed. Refresh and try again.");
  } else await db.enquiry.create({ data: fields });
  revalidatePath("/admin/custom");
}
