import Link from "next/link";
import type { ReactNode } from "react";
import { currentStaff } from "@/lib/auth";
import SignOutButton from "@/components/admin/SignOutButton";
import AdminNavigation, { type NavigationGroup } from "@/components/admin/AdminNavigation";
import { can, type Permission } from "@/lib/permissions";

export default async function AdminShell({ children }: { children: ReactNode }) {
  const staff = await currentStaff();
  const groups: (Omit<NavigationGroup, "items"> & { items: (NavigationGroup["items"][number] & { permission: Permission })[] })[] = [
    { label: "Workspace", items: [
      { href: "/admin", label: "Orders", permission: "orders:read" },
      { href: "/pos", label: "Point of sale", permission: "pos:access" },
      { href: "/admin/reports", label: "Reports", permission: "orders:read" },
      { href: "/admin/payments", label: "Payments", permission: "orders:manage" },
      { href: "/admin/returns", label: "Returns", permission: "orders:refund" },
    ] },
    { label: "Store", items: [
      { href: "/admin?tab=products", label: "Catalogue & stock", permission: "products:read" },
      { href: "/admin/content", label: "Website content", permission: "content:manage" },
      { href: "/admin?tab=reviews", label: "Reviews", permission: "content:manage" },
      { href: "/admin?tab=testimonials", label: "Testimonials", permission: "content:manage" },
      { href: "/admin/coupons", label: "Coupons", permission: "settings:manage" },
    ] },
    { label: "Customers", items: [
      { href: "/admin/customers", label: "Directory", permission: "customers:read" },
      { href: "/admin/custom", label: "Custom orders", permission: "enquiries:manage" },
      { href: "/admin?tab=enquiries", label: "Enquiries", permission: "enquiries:manage" },
      { href: "/admin?tab=appointments", label: "Appointments", permission: "appointments:manage" },
    ] },
    { label: "Administration", items: [
      { href: "/admin?tab=settings", label: "Store settings", permission: "settings:manage" },
      { href: "/admin/integrations", label: "Integrations", permission: "settings:manage" },
      { href: "/admin/staff", label: "Staff and roles", permission: "staff:manage" },
      { href: "/admin/audit", label: "Activity log", permission: "audit:read" },
    ] },
  ];
  const visible = groups.map(group => ({
    ...group,
    items: group.items.filter(item => can(staff, item.permission))
      .map(({ href, label }) => ({ href, label })),
  })).filter(group => group.items.length);
  return <div className="min-h-screen bg-[#FBF6EE] text-[#4A1230]">
    <header className="sticky top-0 z-30 flex min-h-16 items-center gap-4 border-b border-[#4A1230]/10 bg-white/95 px-4 backdrop-blur md:px-8">
      <Link href="/admin" className="mr-auto font-serif text-2xl">Niaa <span className="font-sans text-xs uppercase tracking-[.2em] text-[#865B28]">Studio</span></Link>
      <Link href="/" className="hidden text-sm underline-offset-4 hover:underline sm:block">View storefront</Link>
      <span className="hidden text-sm text-[#4A1230]/70 sm:block">{staff?.name} · {staff?.role}</span>
      <SignOutButton />
    </header>
    <div className="mx-auto grid max-w-[1600px] items-start gap-4 p-4 md:grid-cols-[230px_minmax(0,1fr)] md:p-6">
      <AdminNavigation groups={visible} />
      <main className="min-w-0">{children}</main>
    </div>
  </div>;
}
