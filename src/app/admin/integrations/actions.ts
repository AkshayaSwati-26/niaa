"use server";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { deliverOutbox } from "@/lib/outbox";
import { runMaintenance } from "@/lib/maintenance";
import { revalidatePath } from "next/cache";

export async function resendMessage(id: string) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "settings:manage")) throw new Error("Owner access required.");
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) throw new Error("Email delivery is not configured.");
  const row = await db.outbox.findUniqueOrThrow({ where: { id } });
  if (row.status === "SENT") throw new Error("This message was already sent.");
  await deliverOutbox(id);
  return (await db.outbox.findUniqueOrThrow({ where: { id } })).status;
}

export async function runOperationsNow() {
  const staff = await currentStaff();
  if (!staff || !can(staff, "settings:manage")) throw new Error("Owner access required.");
  const result = await runMaintenance();
  let attempted = 0;
  if (process.env.RESEND_API_KEY && process.env.MAIL_FROM) {
    const pending = await db.outbox.findMany({ where: { status: { in: ["PENDING", "FAILED"] } }, orderBy: { createdAt: "asc" }, take: 50, select: { id: true } });
    for (const row of pending) { await deliverOutbox(row.id); attempted++; }
  }
  revalidatePath("/admin/integrations");
  return { ...result, attempted };
}
