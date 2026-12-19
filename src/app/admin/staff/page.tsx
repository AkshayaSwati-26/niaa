import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import StaffConsole from "@/components/admin/StaffConsole";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";

export const dynamic = "force-dynamic";
export default async function StaffPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "staff:manage")) redirect("/admin");
  return <AdminShell><StaffConsole /></AdminShell>;
}
