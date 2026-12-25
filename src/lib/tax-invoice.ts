import type { Prisma } from "@prisma/client";
import { inclusiveGst } from "./gst";

export type InvoiceLine = { itemId?: string; title: string; size: string; qty: number; hsn: string; rate: string; gross: number; taxable: number; cgst: number; sgst: number; igst: number };
export type TaxInvoiceSnapshot = {
  issuedAt: string; supplier: { name: string; address: string; gstin: string; stateCode: string; stateName: string };
  supply: { code: string; name: string }; buyerGstin: string; lines: InvoiceLine[]; missing: string[];
};
type SourceLine = { id?: string; title: string; size: string; qty: number; price: number; hsn: string | null; rate: number | null; discount?: number };

export function makeTaxInvoice(input: { items: SourceLine[]; subtotal: number; discount: number; shipping: number; collectionFee?: number; supply?: { code: string; name: string }; buyerGstin?: string; issuedAt: Date }, env: Record<string, string | undefined> = process.env): TaxInvoiceSnapshot {
  const gstin = (env.GSTIN || "").trim().toUpperCase();
  const supplier = { name: (env.BUSINESS_NAME || "").trim(), address: (env.BUSINESS_ADDRESS || "").trim(), gstin, stateCode: gstin.slice(0, 2), stateName: (env.BUSINESS_GST_STATE || "").trim() };
  const supply = input.supply || { code: "", name: "" }, missing: string[] = [];
  if (!supplier.name || !supplier.address || !/^\d{2}[A-Z0-9]{13}$/.test(gstin) || !supplier.stateName) missing.push("Supplier name, address, GSTIN and state");
  if (!/^\d{2}$/.test(supply.code) || !supply.name) missing.push("Place of supply");
  const sources = [...input.items];
  if (input.shipping > 0) {
    const rate = env.GST_SHIPPING_RATE?.trim();
    sources.push({ title: "Shipping", size: "", qty: 1, price: input.shipping, hsn: env.GST_SHIPPING_HSN || null, rate: rate ? Number(rate) : null });
  }
  if (input.collectionFee && input.collectionFee > 0) {
    const rate = env.GST_COD_RATE?.trim();
    sources.push({ title: "Collection fee", size: "", qty: 1, price: input.collectionFee, hsn: env.GST_COD_HSN || null, rate: rate ? Number(rate) : null });
  }
  const gross = sources.map(i => i.price * i.qty * 100);
  const lineDiscounts = sources.map((item, i) => i < input.items.length ? (item.discount || 0) * 100 : 0);
  const discountPaise = input.discount * 100 - lineDiscounts.reduce((a, b) => a + b, 0);
  const net = gross.map((amount, i) => amount - lineDiscounts[i]);
  const base = net.slice(0, input.items.length).reduce((a, b) => a + b, 0);
  if (discountPaise < 0 || net.some(n => n < 0) || discountPaise > base) throw new Error("Invalid invoice discount.");
  const allocations = sources.map((_, i) => i < input.items.length && base ? Math.floor(discountPaise * net[i] / base) : 0);
  let remainder = discountPaise - allocations.reduce((a, b) => a + b, 0);
  const fractions = input.items.map((_, i) => ({ i, fraction: base ? (discountPaise * net[i]) % base : 0 })).sort((a, b) => b.fraction - a.fraction);
  for (const { i } of fractions) { if (remainder <= 0) break; allocations[i]++; remainder--; }
  const lines = sources.map((item, index): InvoiceLine => {
    const amount = net[index] - allocations[index], rate = item.rate === null ? "" : String(item.rate);
    const valid = !!item.hsn && /^\d{4,8}$/.test(item.hsn) && /^\d+(\.\d{1,2})?$/.test(rate) && Number(rate) <= 100;
    if (!valid) missing.push(`HSN and GST rate for ${item.title}`);
    const tax = valid && supply.code && supplier.stateCode ? inclusiveGst(amount, rate, supplier.stateCode, supply.code) : { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    return { itemId: item.id, title: item.title, size: item.size, qty: item.qty, hsn: item.hsn || "", rate, gross: amount, ...tax };
  });
  return { issuedAt: input.issuedAt.toISOString(), supplier, supply, buyerGstin: input.buyerGstin || "", lines, missing };
}

export async function saveTaxInvoice(tx: Prisma.TransactionClient, order: { id: string; channel: string; placeOfSupply: string | null; subtotal: number; discount: number; shipping: number; items: { id: string; variantId: string; title: string; size: string; qty: number; price: number; discount?: number }[] }) {
  const variants = await tx.variant.findMany({ where: { id: { in: order.items.map(i => i.variantId) } }, select: { id: true, hsn: true, gstRate: true } });
  const details = await tx.setting.findUnique({ where: { key: `invoice.details.${order.id}` } });
  const meta = details ? JSON.parse(details.value) as { buyerGstin?: string; collectionFee?: number } : {};
  const [code, name] = (order.placeOfSupply || "").split("|");
  const supplierCode = (process.env.GSTIN || "").trim().slice(0, 2);
  const supply = code && name ? { code, name } : order.channel === "POS" ? { code: supplierCode, name: process.env.BUSINESS_GST_STATE || "" } : undefined;
  const snapshot = makeTaxInvoice({ ...order, shipping: order.shipping - (meta.collectionFee || 0), collectionFee: meta.collectionFee, supply, buyerGstin: meta.buyerGstin, issuedAt: new Date(), items: order.items.map(item => {
    const variant = variants.find(v => v.id === item.variantId);
    return { ...item, hsn: variant?.hsn || null, rate: variant?.gstRate != null ? Number(variant.gstRate) : null };
  }) });
  await tx.setting.create({ data: { key: `invoice.tax.${order.id}`, value: JSON.stringify(snapshot) } });
}

export function creditTaxSnapshot(original: TaxInvoiceSnapshot, requested: { id: string; qty: number }[], complete: boolean, refund: number, issuedAt: Date): TaxInvoiceSnapshot {
  const selected = original.lines.flatMap(line => {
    const quantity = requested.find(r => r.id === line.itemId)?.qty;
    if (quantity) return [{ line, qty: quantity, weight: line.gross * quantity / line.qty }];
    if (complete && !line.itemId && line.title === "Shipping") return [{ line, qty: 1, weight: line.gross }];
    return [];
  });
  const missing = [...original.missing];
  if (requested.some(r => !selected.some(s => s.line.itemId === r.id)) || !selected.length) missing.push("Original invoice item references");
  const weight = selected.reduce((sum, s) => sum + s.weight, 0), total = refund * 100;
  const amounts = selected.map(s => weight ? Math.floor(total * s.weight / weight) : 0);
  let remainder = total - amounts.reduce((a, b) => a + b, 0);
  const fractions = selected.map((s, i) => ({ i, fraction: weight ? total * s.weight / weight - amounts[i] : 0 })).sort((a, b) => b.fraction - a.fraction);
  for (const { i } of fractions) { if (remainder <= 0) break; amounts[i]++; remainder--; }
  const lines = selected.map(({ line, qty }, i) => {
    const tax = !missing.length ? inclusiveGst(amounts[i], line.rate, original.supplier.stateCode, original.supply.code) : { taxable: 0, cgst: 0, sgst: 0, igst: 0 };
    return { ...line, qty, gross: amounts[i], ...tax };
  });
  return { ...original, issuedAt: issuedAt.toISOString(), lines, missing };
}
