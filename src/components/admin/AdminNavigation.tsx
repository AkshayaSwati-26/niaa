"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";

export type NavigationGroup = { label: string; items: { href: string; label: string }[] };

export default function AdminNavigation({ groups }: { groups: NavigationGroup[] }) {
  const pathname = usePathname();
  const params = useSearchParams();
  const [open, setOpen] = useState(false);
  const current = pathname === "/admin"
    ? params.get("tab") && params.get("tab") !== "orders" ? "/admin?tab=" + params.get("tab") : "/admin"
    : pathname;
  return <aside className="rounded-2xl border border-[#4A1230]/10 bg-white/80 md:sticky md:top-20 md:max-h-[calc(100vh-6rem)] md:overflow-y-auto">
    <button type="button" className="flex w-full items-center justify-between px-4 py-3 font-medium md:hidden" aria-expanded={open} aria-controls="admin-links" onClick={() => setOpen(!open)}>
      Admin navigation <span aria-hidden="true">{open ? "−" : "+"}</span>
    </button>
    <nav id="admin-links" aria-label="Admin navigation" className={`${open ? "block" : "hidden"} p-3 md:block`}>
      {groups.map(group => <div key={group.label} className="mb-4 last:mb-0">
        <p className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wider text-[#805B35]">{group.label}</p>
        <div className="grid gap-1">{group.items.map(item => <Link key={item.href} href={item.href}
          aria-current={current === item.href ? "page" : undefined}
          onClick={() => setOpen(false)}
          className={`rounded-lg px-3 py-2 text-sm transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2457A] ${current === item.href ? "bg-[#4A1230] font-medium text-white" : "text-[#4A1230]/80 hover:bg-[#F5E5E9]"}`}>
          {item.label}
        </Link>)}</div>
      </div>)}
    </nav>
  </aside>;
}
