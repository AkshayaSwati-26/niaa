"use client";

import { useState } from "react";
import { field, money, paise, secondary, type Sale } from "./types";

export default function ReceiptPanel({ sale, onNew }: { sale: Sale; onNew: () => void }) {
  const [format, setFormat] = useState<"58" | "80" | "a4">("80");
  const { order, snapshot } = sale;
  const tax = (key: "taxable" | "cgst" | "sgst" | "igst") => snapshot?.lines.reduce((n, l) => n + l[key], 0) || 0;
  const share = "Niaa Boutique · " + (order.invoiceNumber || order.number) + " · Total " + money(order.total);
  return <section className="mt-5 rounded-2xl border border-[#4A1230]/15 bg-white p-5">
    <div className="pos-no-print flex flex-wrap items-center gap-2">
      <h2 className="mr-auto font-serif text-3xl">Sale completed</h2>
      <select aria-label="Print format" className={field} value={format} onChange={e => setFormat(e.target.value as typeof format)}>
        <option value="58">58 mm thermal</option><option value="80">80 mm thermal</option><option value="a4">A4 invoice</option>
      </select>
      <button className={secondary} onClick={() => window.print()}>Print</button>
      <a className={secondary + " inline-flex items-center"} href={"https://wa.me/?text=" + encodeURIComponent(share)} target="_blank" rel="noreferrer">WhatsApp summary</a>
      <a className={secondary + " inline-flex items-center"} href={"mailto:?subject=" + encodeURIComponent("Niaa receipt") + "&body=" + encodeURIComponent(share)}>Email summary</a>
      <button className={secondary} onClick={onNew}>New bill</button>
    </div>
    <div className={"pos-printable mx-auto mt-4 border border-[#4A1230]/15 p-4 " + (format === "a4" ? "max-w-3xl" : format === "58" ? "max-w-[58mm]" : "max-w-[80mm]")}>
      <img src="/brand/niaa-rose-gold.webp" alt="" className="mx-auto h-12 w-20 object-contain" />
      <h3 className="text-center font-serif text-3xl">{snapshot?.supplier.name || "Niaa Boutique"}</h3>
      <p className="text-center text-xs">{snapshot?.supplier.address}</p>
      <p className="text-center text-xs">{snapshot?.supplier.gstin && "GSTIN " + snapshot.supplier.gstin}</p>
      <h4 className="mt-3 font-semibold">{snapshot?.missing.length || !snapshot ? "Draft invoice" : "Tax invoice"}</h4>
      <p className="text-xs">{order.invoiceNumber || order.number}</p>
      <p className="text-xs">{new Date(order.createdAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</p>
      <p className="text-xs">{order.customer}</p>
      {format === "a4" && snapshot ? <table className="mt-5 w-full text-left text-sm">
        <thead><tr className="border-b"><th>Description</th><th>HSN</th><th>Qty</th><th>GST</th><th>Total</th></tr></thead>
        <tbody>{snapshot.lines.map((l, i) => <tr key={i} className="border-b border-[#4A1230]/15">
          <td className="py-2">{l.title} {l.size}</td><td>{l.hsn || "—"}</td><td>{l.qty}</td><td>{l.rate ? l.rate + "%" : "—"}</td><td>{paise(l.gross)}</td>
        </tr>)}</tbody>
      </table> : snapshot?.lines.map((l, i) => <div key={i} className="border-b border-[#4A1230]/15 py-2 text-sm">
        <p>{l.title} {l.size}</p><p className="flex justify-between"><span>{l.qty} × · HSN {l.hsn || "—"}</span><span>{paise(l.gross)}</span></p>
      </div>)}
      {!snapshot && order.items.map(l => <p key={l.id}>{l.title} · {l.qty}</p>)}
      <div className="mt-3 text-xs">
        {(["taxable", "cgst", "sgst", "igst"] as const).map(k => <p key={k} className="flex justify-between"><span>{k.toUpperCase()}</span><span>{paise(tax(k))}</span></p>)}
        {order.payments.map(p => <p key={p.id}>{p.method} · {money(p.amount)}</p>)}
      </div>
      <p className="mt-3 flex justify-between border-t border-[#4A1230]/30 pt-2 font-semibold"><span>Total</span><span>{money(order.total)}</span></p>
      {!!snapshot?.missing.length && <p className="mt-2 text-xs">Tax details incomplete. Review before issuing a final GST invoice.</p>}
    </div>
    <style>{`@media print { @page { size: ${format === "a4" ? "A4" : format + "mm 200mm"}; margin: 3mm; } }`}</style>
  </section>;
}
