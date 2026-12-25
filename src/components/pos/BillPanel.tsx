"use client";

import { useEffect, useState } from "react";
import { field, money, paise, secondary, type BillLine, type BillPreview } from "./types";
import CustomerPicker from "./CustomerPicker";

export type BillDetails = { customer: string; phone: string; customerId?: string; buyerGstin: string; supplyCode: string; supplyName: string };
export const emptyDetails: BillDetails = { customer: "", phone: "", buyerGstin: "", supplyCode: "", supplyName: "" };

export default function BillPanel({ lines, setLines, details, setDetails, discount, setDiscount, coupon, setCoupon,
  preview, onPay, onHold, ready }: {
  lines: BillLine[]; setLines: (lines: BillLine[]) => void; details: BillDetails; setDetails: (d: BillDetails) => void;
  discount: number; setDiscount: (n: number) => void; coupon: string; setCoupon: (c: string) => void;
  preview: BillPreview | null; onPay: () => void; onHold: () => void; ready: boolean;
}) {
  const [couponEntry, setCouponEntry] = useState(coupon);
  const [discountType, setDiscountType] = useState<"fixed" | "percent">("fixed");
  const [discountValue, setDiscountValue] = useState("0");
  const subtotal = lines.reduce((sum, l) => sum + l.variant.product.price * l.qty, 0);
  const lineDiscount = lines.reduce((sum, l) => sum + l.discount, 0);
  useEffect(() => {
    if (discountType !== "percent") return;
    const n = Math.max(0, Math.floor(Number(discountValue) || 0));
    setDiscount(Math.floor(Math.max(0, subtotal - lineDiscount) * Math.min(n, 100) / 100));
  }, [discountValue, discountType, subtotal, lineDiscount, setDiscount]);
  const update = (index: number, patch: Partial<BillLine>) => setLines(lines.map((l, i) => i === index ? { ...l, ...patch } : l));
  const detail = (key: keyof BillDetails, value: string) => setDetails({ ...details, [key]: value });
  const taxes = preview?.snapshot.lines || [];
  const sum = (key: "taxable" | "cgst" | "sgst" | "igst") => taxes.reduce((n, l) => n + l[key], 0);
  const total = preview ? preview.subtotal - preview.discount : subtotal;
  return <section className="min-w-0 rounded-2xl border border-[#4A1230]/10 bg-white p-4 shadow-sm md:p-5">
    <h2 className="font-serif text-3xl">Current bill</h2>
    <CustomerPicker details={details} onChange={setDetails} />
    <details className="mt-3 text-sm"><summary className="cursor-pointer py-2">GST invoice details</summary>
      <div className="grid gap-2">
        <input className={field} placeholder="Recipient GSTIN" value={details.buyerGstin} onChange={e => detail("buyerGstin", e.target.value.toUpperCase())} />
        <input className={field} placeholder="Place of supply state" value={details.supplyName} onChange={e => detail("supplyName", e.target.value)} />
        <input className={field} placeholder="State code" maxLength={2} value={details.supplyCode} onChange={e => detail("supplyCode", e.target.value)} />
      </div>
    </details>
    <div className="my-4 grid max-h-[38vh] gap-3 overflow-y-auto">
      {!lines.length && <p className="rounded-xl bg-[#FBF6EE] p-4 text-sm">Select a catalogue item to begin.</p>}
      {lines.map((l, i) => <div key={l.variant.id} className="rounded-xl border border-[#4A1230]/15 p-3">
        <div className="flex items-start justify-between gap-2"><div><b>{l.variant.product.title}</b><p className="text-sm">{l.variant.size} · {money(l.variant.product.price)}</p></div>
          <button className={secondary} onClick={() => setLines(lines.filter((_, n) => n !== i))}>Remove</button></div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <button aria-label="Decrease quantity" className={secondary} onClick={() => update(i, { qty: Math.max(1, l.qty - 1), discount: Math.min(l.discount, l.variant.product.price * Math.max(1, l.qty - 1)) })}>−</button>
          <span>{l.qty}</span><button aria-label="Increase quantity" className={secondary} onClick={() => update(i, { qty: Math.min(l.variant.product.madeToOrder ? 100 : l.variant.stock, l.qty + 1) })}>+</button>
          <label className="ml-auto text-xs">Line discount ₹
            <input type="number" min="0" max={l.variant.product.price * l.qty} className={field + " ml-2 w-20"} value={l.discount}
              onChange={e => update(i, { discount: Math.min(l.variant.product.price * l.qty, Math.max(0, Math.floor(Number(e.target.value) || 0))) })} /></label>
        </div>
      </div>)}
    </div>
    <div className="grid gap-2 border-t border-[#4A1230]/15 pt-3">
      <div className="flex gap-2"><select className={field} aria-label="Bill discount type" value={discountType} onChange={e => setDiscountType(e.target.value as "fixed" | "percent")}>
        <option value="fixed">₹ discount</option><option value="percent">% discount</option></select>
      <input aria-label="Bill discount" type="number" min="0" className={field + " min-w-0 flex-1"} value={discountType === "fixed" ? discount : discountValue} onChange={e => {
        setDiscountValue(e.target.value);
        if (discountType === "fixed") setDiscount(Math.max(0, Math.floor(Number(e.target.value) || 0)));
      }} /></div>
      <div className="flex gap-2"><input className={field + " min-w-0 flex-1"} placeholder="Coupon code" value={couponEntry} onChange={e => setCouponEntry(e.target.value.toUpperCase())} />
        <button className={secondary} onClick={() => setCoupon(coupon ? "" : couponEntry.trim())}>{coupon ? "Remove" : "Apply"}</button></div>
      {coupon && <p className="text-sm">Coupon: {coupon}</p>}
      <div className="grid gap-1 text-sm">
        <p className="flex justify-between"><span>Subtotal</span><span>{money(subtotal)}</span></p>
        <p className="flex justify-between"><span>Discounts</span><span>−{money(preview?.discount ?? lineDiscount + discount)}</span></p>
        {preview && <>
          <p className="flex justify-between"><span>Taxable value</span><span>{paise(sum("taxable"))}</span></p>
          <p className="flex justify-between"><span>CGST / SGST</span><span>{paise(sum("cgst"))} / {paise(sum("sgst"))}</span></p>
          <p className="flex justify-between"><span>IGST</span><span>{paise(sum("igst"))}</span></p>
          {!!preview.snapshot.missing.length && <p className="text-[#84264c]">Tax details incomplete. Check GST settings and item HSN.</p>}
        </>}
      </div>
      <p className="flex justify-between border-t border-[#4A1230]/15 pt-3 text-2xl font-semibold"><span>Balance due</span><span>{money(total)}</span></p>
      <div className="grid grid-cols-2 gap-2"><button className={secondary} disabled={!lines.length || !ready} onClick={onHold}>Hold · Ctrl H</button>
        <button className="min-h-11 rounded-xl bg-[#A3345F] px-4 font-medium text-white disabled:opacity-45 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#A3345F]"
          disabled={!lines.length || !ready || total <= 0} onClick={onPay}>Pay · F4</button></div>
    </div>
  </section>;
}
