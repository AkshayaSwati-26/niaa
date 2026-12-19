import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";
import { admin, currentStaff, hash } from "@/lib/auth";

const updateStaff = z.object({
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().max(254).transform((email) => email.toLowerCase()).optional(),
  password: z.string().min(12).max(200).optional(),
  role: z.enum(["OWNER", "MANAGER", "CASHIER", "CONTENT", "SUPPORT"]).optional(),
  active: z.boolean().optional(),
  signOutEverywhere: z.boolean().optional(),
}).refine((value) => Object.values(value).some((entry) => entry !== undefined), { message: "At least one field is required." });

export const PATCH = admin(async (request, context) => {
  const actor = await currentStaff();
  const { id } = await context.params;
  const parsed = updateStaff.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Invalid staff update." }, { status: 400 });
  const input = parsed.data;
  const { password, signOutEverywhere, ...fields } = input;
  try {
    const staff = await db.$transaction(async (tx) => {
      let existing = await tx.staff.findUnique({ where: { id } });
      if (!existing) return null;
      const nextRole = input.role || existing.role;
      const nextActive = input.active ?? existing.active;
      if (existing.role === "OWNER" && existing.active && (nextRole !== "OWNER" || !nextActive)) {
        // Lock the active owner rows so concurrent demotions cannot remove the final owner.
        await tx.$queryRaw`SELECT "id" FROM "Staff" WHERE "role" = 'OWNER' AND "active" = true FOR UPDATE`;
        existing = await tx.staff.findUnique({ where: { id } });
        if (!existing) return null;
        const owners = await tx.staff.count({ where: { role: "OWNER", active: true } });
        if (existing?.role === "OWNER" && existing.active && owners <= 1) return "last-owner" as const;
      }
      const invalidate = !!password || !!signOutEverywhere || input.active === false || (input.role !== undefined && input.role !== existing.role);
      const updated = await tx.staff.update({ where: { id }, data: {
        ...fields,
        ...(password ? { passwordHash: hash(password) } : {}),
        ...(invalidate ? { tokenVersion: { increment: 1 } } : {}),
      }, select: { id: true, name: true, email: true, role: true, active: true, lastLoginAt: true, createdAt: true } });
      await tx.auditLog.create({ data: { staffId: actor?.id, action: "UPDATE", entity: "staff", entityId: updated.id,
        before: { name: existing.name, email: existing.email, role: existing.role, active: existing.active },
        after: { name: updated.name, email: updated.email, role: updated.role, active: updated.active, passwordReset: !!password, sessionsRevoked: invalidate } } });
      return updated;
    });
    if (staff === "last-owner") return NextResponse.json({ error: "At least one active owner must remain." }, { status: 409 });
    if (!staff) return NextResponse.json({ error: "Staff member not found." }, { status: 404 });
    return NextResponse.json(staff);
  } catch (error: any) {
    if (error?.code === "P2002") return NextResponse.json({ error: "A staff account with that email already exists." }, { status: 409 });
    throw error;
  }
});
