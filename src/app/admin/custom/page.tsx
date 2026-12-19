import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CustomOrders from "@/components/admin/CustomOrders";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { listCustomOrders } from "./actions";

export const dynamic = "force-dynamic";
export default async function CustomPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "enquiries:manage")) redirect("/admin");
  return <AdminShell><CustomOrders initial={await listCustomOrders()} /></AdminShell>;
}
