"use server";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { couponListSchema } from "@/lib/coupons";

export async function saveCoupons(input: unknown) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "settings:manage")) throw new Error("Owner access required.");
  const rows = couponListSchema.parse(input), value = JSON.stringify(rows);
  await db.setting.upsert({ where: { key: "coupons.catalog" }, create: { key: "coupons.catalog", value }, update: { value } });
  return rows;
}
