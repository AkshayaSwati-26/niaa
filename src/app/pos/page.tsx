import { redirect } from "next/navigation";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import Register from "@/components/pos/Register";

export const dynamic = "force-dynamic";
export default async function PosPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "pos:access")) redirect("/admin");
  return <Register staffName={staff.name} />;
}
