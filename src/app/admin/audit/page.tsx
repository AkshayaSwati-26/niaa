import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import AuditViewer from "@/components/admin/AuditViewer";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export default async function AuditPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "audit:read")) redirect("/admin");
  return <AdminShell><AuditViewer /></AdminShell>;
}
