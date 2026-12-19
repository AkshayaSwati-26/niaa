import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ReportView from "@/components/admin/ReportView";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { businessReport } from "@/lib/reports";

export const dynamic = "force-dynamic";
export default async function ReportsPage({ searchParams }: { searchParams: { from?: string; to?: string } }) {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "orders:read")) redirect("/admin");
  const today = new Date().toISOString().slice(0, 10);
  const valid = (s?: string) => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s));
  const from = valid(searchParams.from) ? searchParams.from! : new Date(Date.now() - 29 * 86400000).toISOString().slice(0, 10);
  const to = valid(searchParams.to) ? searchParams.to! : today;
  const start = new Date(`${from}T00:00:00+05:30`), end = new Date(new Date(`${to}T00:00:00+05:30`).getTime() + 86400000);
  if (end <= start || end.getTime() - start.getTime() > 366 * 86400000) redirect("/admin/reports");
  return <AdminShell><ReportView report={await businessReport(start, end)} from={from} to={to} /></AdminShell>;
}
