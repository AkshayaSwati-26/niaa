"use server";

import { revalidatePath } from "next/cache";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { cmsSchema, readCms, type CmsState } from "@/lib/cms";

export async function saveContent(content: unknown, mode: "draft" | "publish" | "schedule" | "revert", scheduledAt?: string) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "content:manage")) throw new Error("Content access is required.");
  const state = await readCms();
  const parsed = cmsSchema.parse(content);
  let next: CmsState = { ...state, draft: parsed, updatedAt: new Date().toISOString() };
  if (mode === "publish") next = { draft: parsed, published: parsed, previous: state.published, updatedAt: next.updatedAt };
  if (mode === "schedule") {
    if (!scheduledAt || !Number.isFinite(Date.parse(scheduledAt)) || Date.parse(scheduledAt) <= Date.now()) throw new Error("Choose a future time.");
    next.scheduledAt = scheduledAt;
    next.scheduled = parsed;
  }
  if (mode === "revert") {
    if (!state.previous) throw new Error("There is no previous publication.");
    next = { draft: state.previous, published: state.previous, previous: state.published, updatedAt: next.updatedAt };
  }
  await db.setting.upsert({ where: { key: "cms.home" }, create: { key: "cms.home", value: JSON.stringify(next) }, update: { value: JSON.stringify(next) } });
  revalidatePath("/");
  revalidatePath("/api/settings");
  return next;
}
