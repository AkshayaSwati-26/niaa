import { redirect } from "next/navigation";
import AdminShell from "@/components/admin/AdminShell";
import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import OutboxView from "@/components/admin/OutboxView";
import OperationsRun from "@/components/admin/OperationsRun";

export const dynamic = "force-dynamic";
export default async function IntegrationsPage() {
  const staff = await currentStaff();
  if (!staff?.active) redirect("/admin/login");
  if (!can(staff, "settings:manage")) redirect("/admin");
  const integrations = [
    { name: "Razorpay", configured: !!(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET && process.env.RAZORPAY_WEBHOOK_SECRET), description: "Online payment gateway" },
    { name: "Resend", configured: !!(process.env.RESEND_API_KEY && process.env.MAIL_FROM), description: "Email delivery" },
    { name: "Cloudinary", configured: !!(process.env.CLOUDINARY_CLOUD_NAME && process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET), description: "Catalogue media" },
    { name: "Shiprocket", configured: !!(process.env.SHIPROCKET_EMAIL && process.env.SHIPROCKET_PASSWORD), description: "Shipping integration" },
    { name: "Upstash", configured: !!(process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN), description: "Rate limit storage" },
  ];
  const outbox = await db.outbox.findMany({ orderBy: { createdAt: "desc" }, take: 100, select: { id: true, recipient: true, subject: true, status: true, createdAt: true, attempts: true } });
  return <AdminShell><div className="grid gap-5 text-[#4A1230]"><div><p className="text-xs uppercase tracking-widest text-[#865B28]">Operations</p><h1 className="font-serif text-4xl">Integrations</h1></div>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{integrations.map(i => <section key={i.name} className="rounded-xl border border-[#4A1230]/10 bg-white p-4"><h2 className="font-serif text-2xl">{i.name}</h2><p className="text-sm">{i.description}</p><p className={`mt-3 text-xs font-medium ${i.configured ? "text-emerald-700" : "text-amber-800"}`}>{i.configured ? "Configuration present" : "Not configured"}</p></section>)}</div>
    <section className="rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Backups</h2><p className="mt-2 text-sm">Backup automation and restore verification are pending. Review your Supabase backup plan before taking real orders.</p></section>
    <OperationsRun />
    <OutboxView initial={outbox} />
  </div></AdminShell>;
}
