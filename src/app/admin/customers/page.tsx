import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CustomerDirectory from "@/components/admin/CustomerDirectory";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";
export default async function CustomersPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "customers:read")) redirect("/admin");
  const users = await db.user.findMany({ select: { id: true, name: true, email: true, phone: true }, orderBy: { name: "asc" }, take: 500 });
  const keys = users.map(u => `customer.measurements.${u.id}`);
  const profiles = await db.setting.findMany({ where: { key: { in: keys } } });
  const orders = await db.order.groupBy({ by: ["userId"], where: { userId: { in: users.map(u => u.id) } }, _count: { _all: true }, _sum: { total: true } });
  const rows = users.map(u => {
    let measurements = { blouse: "", kurti: "", notes: "" };
    try { const stored = profiles.find(p => p.key === `customer.measurements.${u.id}`); if (stored) measurements = { ...measurements, ...JSON.parse(stored.value) }; } catch { /* Leave an empty profile. */ }
    const summary = orders.find(o => o.userId === u.id);
    return { ...u, measurements, orderCount: summary?._count._all || 0, orderValue: summary?._sum.total || 0 };
  });
  return <AdminShell><CustomerDirectory initial={rows} editable={can(staff, "customers:manage")} /></AdminShell>;
}
