import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import ContentEditor from "@/components/admin/ContentEditor";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { readCms } from "@/lib/cms";

export const dynamic = "force-dynamic";
export default async function ContentPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "content:manage")) redirect("/admin");
  return <AdminShell><ContentEditor initial={await readCms()} /></AdminShell>;
}
