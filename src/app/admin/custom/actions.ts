"use server";
import { z } from "zod";
import { db } from "@/lib/db";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { revalidatePath } from "next/cache";

const stages = ["ENQUIRY", "QUOTED", "ADVANCE_PAID", "IN_PRODUCTION", "TRIAL", "READY", "DELIVERED"] as const;
const details = z.object({ title: z.string().min(1).max(150), stage: z.enum(stages), quote: z.number().int().min(0), advance: z.number().int().min(0), due: z.string().max(10), artisan: z.string().max(100), measurements: z.string().max(2000), reference: z.string().max(500), customerNote: z.string().max(1000) }).refine(d => d.advance <= d.quote, "Advance exceeds quote.");
const input = z.object({ id: z.string().optional(), name: z.string().min(2).max(100), phone: z.string().min(8).max(20), details });
export type CustomInput = z.input<typeof input>;

async function allowed() {
  const staff = await currentStaff();
  if (!staff || !can(staff, "enquiries:manage")) throw new Error("Please sign in to manage custom orders.");
}
export async function listCustomOrders() {
  await allowed();
  const rows = await db.enquiry.findMany({ where: { occasion: "CUSTOM_ORDER" }, orderBy: { createdAt: "desc" }, take: 250 });
  return rows.flatMap(row => {
    try { const parsed = details.safeParse(JSON.parse(row.notes)); return parsed.success ? [{ id: row.id, name: row.name, phone: row.phone, details: parsed.data }] : []; } catch { return []; }
  });
}
export async function saveCustomOrder(body: CustomInput) {
  await allowed();
  const data = input.parse(body);
  const fields = { name: data.name, phone: data.phone, occasion: "CUSTOM_ORDER", status: data.details.stage, message: data.details.title, notes: JSON.stringify(data.details), teamNote: data.details.customerNote, referenceUrl: data.details.reference };
  if (data.id) await db.enquiry.update({ where: { id: data.id, occasion: "CUSTOM_ORDER" }, data: fields });
  else await db.enquiry.create({ data: fields });
  revalidatePath("/admin/custom");
}
