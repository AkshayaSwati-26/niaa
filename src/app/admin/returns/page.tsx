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
  const orders = await db.order.findMany({ where: { channel: "POS", status: "PAID" }, orderBy: { createdAt: "desc" }, take: 100,
    select: { id: true, number: true, customer: true, subtotal: true, discount: true, total: true, refundedAmount: true, createdAt: true, items: { select: { id: true, title: true, qty: true, price: true, discount: true } } } });
  const saved = await db.setting.findMany({ where: { key: { in: orders.map(o => `pos.return.${o.id}`) } } });
  const rows = orders.map(order => {
    const record = saved.find(s => s.key === `pos.return.${order.id}`);
    const history = record ? JSON.parse(record.value).entries || [] : [];
    return { ...order, history };
  });
  return <AdminShell><ReturnsDesk initial={rows} /></AdminShell>;
}
