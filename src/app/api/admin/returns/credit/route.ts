import { currentStaff } from "@/lib/auth";
import { can } from "@/lib/permissions";
import { db } from "@/lib/db";
import { creditNoteHtml } from "@/lib/invoice";
import type { TaxInvoiceSnapshot } from "@/lib/tax-invoice";

export async function GET(request: Request) {
  const staff = await currentStaff();
  if (!staff || !can(staff, "orders:refund")) return new Response("Access required", { status: 403 });
  const number = new URL(request.url).searchParams.get("number") || "";
  const payment = await db.payment.findUnique({ where: { provider_reference: { provider: "pos_return", reference: number } }, include: { order: true } });
  const record = await db.setting.findUnique({ where: { key: `invoice.credit.${number}` } });
  if (!payment || !record) return new Response("Not found", { status: 404 });
  const data = JSON.parse(record.value) as { originalInvoice: string | null; originalDate: string | null; snapshot: TaxInvoiceSnapshot | null };
  return new Response(creditNoteHtml({ ...payment.order, total: payment.amount, items: [] }, number, data.originalInvoice, data.snapshot, data.originalDate), { headers: { "content-type": "text/html; charset=utf-8" } });
}
