"use server";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { deliverOutbox } from "@/lib/outbox";

export async function resendMessage(id: string) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "settings:manage")) throw new Error("Owner access required.");
  if (!process.env.RESEND_API_KEY || !process.env.MAIL_FROM) throw new Error("Email delivery is not configured.");
  const row = await db.outbox.findUniqueOrThrow({ where: { id } });
  if (row.status === "SENT") throw new Error("This message was already sent.");
  await deliverOutbox(id);
  return (await db.outbox.findUniqueOrThrow({ where: { id } })).status;
}
