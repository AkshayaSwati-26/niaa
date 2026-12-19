import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import PaymentWorkspace from "@/components/admin/PaymentWorkspace";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { readPaymentSettings } from "@/lib/payment-settings";

export const dynamic = "force-dynamic";
export default async function PaymentsPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  const review = can(staff, "orders:manage"), configure = can(staff, "settings:payments");
  if (!review && !configure) redirect("/admin");
  const [settings, queue, collections] = await Promise.all([
    configure ? readPaymentSettings() : Promise.resolve(null),
    review ? db.order.findMany({ where: { status: "PAYMENT_SUBMITTED" }, orderBy: { createdAt: "asc" },
      select: { id: true, number: true, customer: true, total: true, createdAt: true, payments: { where: { status: "SUBMITTED" }, select: { id: true, reference: true, amount: true, method: true } } } }) : Promise.resolve([]),
    review ? db.order.findMany({ where: { status: "AWAITING_COLLECTION" }, orderBy: { createdAt: "asc" }, select: { id: true, number: true, customer: true, total: true, paymentMethod: true } }) : Promise.resolve([]),
  ]);
  return <AdminShell><PaymentWorkspace settings={settings} queue={queue} collections={collections} canReview={review} /></AdminShell>;
}
