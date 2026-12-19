import type { TaxInvoiceSnapshot } from "./tax-invoice";
import { formatPaise } from "./money";

const esc = (value: unknown) => String(value ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const rupees = (paise: number) => `Rs. ${formatPaise(paise)}`;
export function gstSplit(total: number, ratePct: number) {
  const taxable = Math.round(total / (1 + ratePct / 100));
  return { taxable, gst: total - taxable };
}
type InvoiceOrder = { number: string; invoiceNumber?: string | null; createdAt: Date; customer: string; phone: string; address: string; total: number; shipping: number; discount?: number; items: { title: string; size: string; qty: number; price: number }[] };

export function invoiceHtml(order: InvoiceOrder, _env: Record<string, string | undefined> = process.env, snapshot?: TaxInvoiceSnapshot | null) {
  const complete = !!snapshot && snapshot.missing.length === 0;
  const supplier = snapshot?.supplier;
  const date = new Date(snapshot?.issuedAt || order.createdAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
  const lines = snapshot?.lines || [];
  const sum = (key: "taxable" | "cgst" | "sgst" | "igst") => lines.reduce((n, line) => n + line[key], 0);
  const rows = snapshot ? lines.map(line => `<tr><td>${esc(line.title)} ${esc(line.size)}</td><td>${esc(line.hsn || "—")}</td><td>${line.qty}</td><td>${line.itemId ? "NOS" : "—"}</td><td>${line.rate ? esc(line.rate) + "%" : "—"}</td><td>${rupees(line.taxable)}</td><td>${rupees(line.cgst + line.sgst + line.igst)}</td><td>${rupees(line.gross)}</td></tr>`).join("")
    : order.items.map(line => `<tr><td>${esc(line.title)} ${esc(line.size)}</td><td>—</td><td>${line.qty}</td><td>—</td><td>—</td><td>—</td><td>—</td><td>${rupees(line.price * line.qty * 100)}</td></tr>`).join("");
  return `<!doctype html><html lang="en"><meta charset="utf-8"><title>Invoice ${esc(order.invoiceNumber || order.number)}</title>
<style>body{font:15px/1.55 Georgia,serif;max-width:950px;margin:40px auto;padding:0 20px;color:#2b2220}table{width:100%;border-collapse:collapse}td,th{padding:8px;border-bottom:1px solid #ddd;text-align:left}button{padding:8px 16px}@media print{button{display:none}}</style>
<h1>${esc(supplier?.name || "Niaa Boutique")}</h1><p>${esc(supplier?.address || "")}<br>GSTIN ${esc(supplier?.gstin || "Not recorded")}</p>
<h2>${complete ? "Tax invoice" : "Draft invoice"} ${esc(order.invoiceNumber || order.number)}</h2>
<p>Issued ${esc(date)}<br>Recipient ${esc(order.customer)}<br>${esc(order.address)}<br>${esc(order.phone)}
${snapshot?.buyerGstin ? `<br>Recipient GSTIN ${esc(snapshot.buyerGstin)}` : ""}<br>Place of supply ${esc(snapshot?.supply.name || "Not recorded")} ${esc(snapshot?.supply.code || "")}</p>
<table><thead><tr><th>Description</th><th>HSN</th><th>Qty</th><th>Unit</th><th>GST rate</th><th>Taxable</th><th>Tax</th><th>Total</th></tr></thead><tbody>${rows}</tbody></table>
${complete ? `<p>Taxable value ${rupees(sum("taxable"))}<br>CGST ${rupees(sum("cgst"))}<br>SGST ${rupees(sum("sgst"))}<br>IGST ${rupees(sum("igst"))}</p>` : `<p>Tax details are incomplete. ${esc(snapshot?.missing.join("; ") || "No tax snapshot was recorded.")}.</p>`}
<h3>Total paid ${rupees(order.total * 100)}</h3><p>Authorised representative __________________</p>
<button onclick="print()">Print or save as PDF</button></html>`;
}

export async function loadTaxInvoice(orderId: string) {
  const { db } = await import("./db");
  const row = await db.setting.findUnique({ where: { key: `invoice.tax.${orderId}` } });
  if (!row) return null;
  try { return JSON.parse(row.value) as TaxInvoiceSnapshot; } catch { return null; }
}

export function creditNoteHtml(order: InvoiceOrder, number: string, originalNumber: string | null, snapshot?: TaxInvoiceSnapshot | null, originalDate?: string | null) {
  const document = invoiceHtml({ ...order, invoiceNumber: number, items: [] }, {}, snapshot);
  const date = originalDate ? new Date(originalDate).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" }) : "Date not recorded";
  return document.replace("<h2>Tax invoice ", "<h2>Credit note ").replace("<h2>Draft invoice ", "<h2>Draft credit note ")
    .replace("</h2>", `</h2><p>Original invoice ${esc(originalNumber || "Not recorded")} · ${esc(date)} · Sale ${esc(order.number)}</p>`)
    .replace("Total paid ", "Credit amount ");
}
