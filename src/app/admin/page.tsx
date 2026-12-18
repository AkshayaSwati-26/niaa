import {redirect} from "next/navigation";
import AdminApp from "@/components/AdminApp";
import AdminShell from "@/components/admin/AdminShell";
import {currentStaff} from "@/lib/auth";
import {can} from "@/lib/permissions";
export const dynamic="force-dynamic";
export default async function Admin(){const staff=await currentStaff();if(!staff?.active)redirect("/admin/login");return <AdminShell>{can(staff,"admin:access")?<AdminApp/>:<div className="rounded-2xl border border-plum/10 bg-white/75 p-8"><h1 className="font-serif text-3xl">POS access</h1><p className="mt-2 text-sm text-plum/70">Your cashier account is active. The POS workspace is part of a later delivery phase and is not available in this checkpoint.</p></div>}</AdminShell>}
