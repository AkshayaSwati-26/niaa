import {redirect} from "next/navigation";
import AdminApp from "@/components/AdminApp";
import AdminShell from "@/components/admin/AdminShell";
import {currentStaff} from "@/lib/auth";
import {can} from "@/lib/permissions";
import Link from "next/link";
export const dynamic="force-dynamic";
export default async function Admin(){const staff=await currentStaff();if(!staff?.active)redirect("/admin/login");return <AdminShell>{can(staff,"admin:access")?<AdminApp/>:<div className="rounded-2xl border border-plum/10 bg-white/75 p-8"><h1 className="font-serif text-3xl">Point of sale</h1><p className="mt-2 text-sm text-plum/70">Open your register to start billing.</p><Link href="/pos" className="mt-4 inline-block rounded-lg bg-plum px-4 py-2 text-white">Open register</Link></div>}</AdminShell>}
