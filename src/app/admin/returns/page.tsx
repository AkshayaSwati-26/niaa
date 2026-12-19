import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ReturnsDesk from "@/components/admin/ReturnsDesk";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function ReturnsPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "orders:refund")) redirect("/admin");
  const orders = await db.order.findMany({ where: { channel: "POS", status: "PAID", refundedAmount: 0 }, orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, number: true, customer: true, total: true, createdAt: true, items: { select: { title: true, qty: true } } } });
  return <AdminShell><ReturnsDesk initial={orders} /></AdminShell>;
}
