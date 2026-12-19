"use server";
import { z } from "zod";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";

export async function saveMeasurements(userId: string, input: unknown) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "customers:manage")) throw new Error("Customer management access required.");
  const data = z.object({ blouse: z.string().max(1000), kurti: z.string().max(1000), notes: z.string().max(2000) }).parse(input);
  await db.user.findUniqueOrThrow({ where: { id: userId }, select: { id: true } });
  const key = `customer.measurements.${userId}`, value = JSON.stringify(data);
  await db.setting.upsert({ where: { key }, create: { key, value }, update: { value } });
  return data;
}
