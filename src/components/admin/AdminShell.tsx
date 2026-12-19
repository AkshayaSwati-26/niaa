import Link from "next/link";
import type { ReactNode } from "react";
import { currentStaff } from "@/lib/auth";
import SignOutButton from "@/components/admin/SignOutButton";
import { can } from "@/lib/permissions";

export default async function AdminShell({ children }: { children: ReactNode }) {
  const staff = await currentStaff();
  return <div className="min-h-screen bg-[#FBF6EE] text-[#4A1230]">
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-4 border-b border-[#4A1230]/10 bg-white/90 px-4 backdrop-blur md:px-8">
      <Link href="/admin" className="mr-auto font-serif text-2xl">Niaa <span className="font-sans text-xs uppercase tracking-[.2em] text-[#9A6C3B]">Studio</span></Link>
      <span className="hidden text-sm text-[#4A1230]/65 sm:block">{staff?.name} · {staff?.role}</span>
      <SignOutButton />
    </header>
    <div className="mx-auto grid max-w-[1600px] gap-5 p-4 md:grid-cols-[220px_minmax(0,1fr)] md:p-7">
      <nav aria-label="Admin navigation" className="flex gap-2 overflow-x-auto md:sticky md:top-20 md:h-fit md:flex-col md:overflow-visible">
        {[
          ...(can(staff, "admin:access") ? [["/admin", "Operations"]] : []),
          ...(can(staff, "pos:access") ? [["/pos", "Point of sale"]] : []),
          ...(can(staff, "content:manage") ? [["/admin/content", "Website content"]] : []),
          ...(can(staff, "orders:read") ? [["/admin/reports", "Reports"]] : []),
          ...(can(staff, "orders:refund") ? [["/admin/returns", "POS returns"]] : []),
          ...(can(staff, "customers:read") ? [["/admin/customers", "Customers"]] : []),
          ...(can(staff, "orders:manage") || can(staff, "settings:payments") ? [["/admin/payments", "Payments"]] : []),
          ...(can(staff, "enquiries:manage") ? [["/admin/custom", "Custom orders"]] : []),
          ...(can(staff, "settings:manage") ? [["/admin/integrations", "Integrations"]] : []),
          ...(can(staff, "settings:manage") ? [["/admin/coupons", "Coupons"]] : []),
          ...(can(staff, "staff:manage") ? [["/admin/staff", "Staff and roles"]] : []),
          ...(can(staff, "audit:read") ? [["/admin/audit", "Audit log"]] : []),
        ].map(([href, label]) => <Link key={href} href={href} className="whitespace-nowrap rounded-xl border border-[#4A1230]/10 bg-white/60 px-4 py-3 text-sm hover:border-[#C2457A]/50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#C2457A]">{label}</Link>)}
      </nav>
      <main className="min-w-0">{children}</main>
    </div>
  </div>;
}
