import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import CouponEditor from "@/components/admin/CouponEditor";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { readCoupons } from "@/lib/coupons";
export const dynamic = "force-dynamic";
export default async function CouponsPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "settings:manage")) redirect("/admin");
  return <AdminShell><CouponEditor initial={await readCoupons()} /></AdminShell>;
}
