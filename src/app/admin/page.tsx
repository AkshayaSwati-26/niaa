import {redirect} from "next/navigation";
import AdminApp from "@/components/AdminApp";
import AdminShell from "@/components/admin/AdminShell";
import {currentStaff} from "@/lib/auth";
import {can} from "@/lib/permissions";
import Link from "next/link";
export const dynamic="force-dynamic";
export default async function Admin({searchParams}:{searchParams:{tab?:string}}){
  const staff=await currentStaff();
  if(!staff?.active)redirect("/admin/login");
  const tabs = ([
    ["orders","orders:read"], ["products","products:read"], ["enquiries","enquiries:manage"],
    ["appointments","appointments:manage"], ["reviews","content:manage"],
    ["testimonials","content:manage"], ["settings","settings:manage"],
  ] as const).filter(([,permission])=>can(staff,permission)).map(([tab])=>tab);
  const tab = tabs.includes(searchParams.tab as typeof tabs[number]) ? searchParams.tab! : tabs[0];
  return <AdminShell>{tab?<AdminApp key={tab} initialTab={tab}/>:<div className="rounded-2xl border border-plum/10 bg-white/75 p-8"><h1 className="font-serif text-3xl">Point of sale</h1><p className="mt-2 text-sm text-plum/70">Open your register to start billing.</p><Link href="/pos" className="mt-4 inline-block rounded-lg bg-plum px-4 py-2 text-white">Open register</Link></div>}</AdminShell>
}
