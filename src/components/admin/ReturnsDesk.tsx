"use client";
import { useState, useTransition } from "react";
import { recordPosReturn } from "@/app/admin/returns/actions";
import { quotePosReturn, type ReturnEntry } from "@/lib/pos-returns";

type Sale = { id: string; number: string; customer: string; subtotal: number; discount: number; total: number; refundedAmount: number; createdAt: Date; items: { id: string; title: string; qty: number; price: number; discount: number }[]; history: ReturnEntry[] };
export default function ReturnsDesk({ initial }: { initial: Sale[] }) {
  const [rows, setRows] = useState(initial), [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Sale | null>(null), [quantities, setQuantities] = useState<Record<string, number>>({});
  const [reason, setReason] = useState(""), [restock, setRestock] = useState(true), [confirmed, setConfirmed] = useState(false);
  const [method, setMethod] = useState<"cash" | "upi" | "card" | "other">("other");
  const [note, setNote] = useState<Awaited<ReturnType<typeof recordPosReturn>> | null>(null), [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
  const items = Object.entries(quantities).filter(([, qty]) => qty > 0).map(([id, qty]) => ({ id, qty }));
  let quote: ReturnType<typeof quotePosReturn> | null = null;
  if (selected && items.length) {
    try { quote = quotePosReturn(selected, selected.history, items); } catch { /* Selection cannot be refunded. */ }
  }
  function available(id: string, qty: number) {
    return qty - (selected?.history.reduce((sum, entry) => sum + entry.items.filter(i => i.id === id).reduce((n, i) => n + i.qty, 0), 0) || 0);
  }
  return <div className="grid gap-4 text-[#4A1230]"><h1 className="font-serif text-4xl">POS returns</h1>
    <p>Record full or partial returns after refunding the customer. This does not transfer funds.</p>
    {message && <p role="status">{message}</p>}
    {note && <section id="credit-note" className="rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Credit note</h2><p>{note.creditNote}</p><p>Sale {note.number}</p><p>Refund ₹{note.amount.toLocaleString("en-IN")}</p><a className={field + " mt-2 inline-block"} target="_blank" rel="noreferrer" href={`/api/admin/returns/credit?number=${encodeURIComponent(note.creditNote)}`}>Open printable credit note</a></section>}
    <input className={field} placeholder="Filter recent sales" value={query} onChange={e => setQuery(e.target.value)} />
    {selected && <section className="grid gap-3 rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Return {selected.number}</h2>
      {selected.items.map(item => <label key={item.id} className="flex items-center gap-3"><span className="mr-auto">{item.title} · {available(item.id, item.qty)} available</span>
        <input aria-label={`Return quantity for ${item.title}`} className={field + " w-20"} type="number" min="0" max={available(item.id, item.qty)} value={quantities[item.id] || 0}
          onChange={e => setQuantities(old => ({ ...old, [item.id]: Math.max(0, Math.min(available(item.id, item.qty), Math.floor(Number(e.target.value)))) }))} /></label>)}
      <p className="font-semibold">Refund {quote ? `₹${quote.amount.toLocaleString("en-IN")}` : "—"}</p>
      <p className="text-sm">Discounts are allocated proportionally. Shipping is refunded with the final items.</p>
      <label className="grid gap-1">Reason<textarea className={field} maxLength={500} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <label className="grid gap-1">Refund method<select className={field} value={method} onChange={e => setMethod(e.target.value as typeof method)}>
        <option value="other">Other / mixed</option><option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option>
      </select></label>
      {method === "cash" && <p className="text-sm">Cash refunds are deducted from your open register shift.</p>}
      <label className="flex gap-2"><input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)} />Return items to stock</label>
      <label className="flex gap-2"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />Refund has been completed</label>
      <div className="flex gap-3"><button disabled={pending || !quote || !confirmed || reason.trim().length < 3} className="rounded-lg bg-[#4A1230] px-4 py-2 text-white disabled:opacity-40" onClick={() => start(async () => {
        try {
          const result = await recordPosReturn(selected.id, reason, restock, confirmed, items, method);
          const entry: ReturnEntry = { ...result, items, reason, restock, method, staffId: "", createdAt: new Date().toISOString() };
          const history = [...selected.history, entry];
          const complete = selected.items.every(item => history.reduce((sum, h) => sum + h.items.filter(i => i.id === item.id).reduce((n, i) => n + i.qty, 0), 0) === item.qty);
          setRows(old => complete ? old.filter(r => r.id !== selected.id) : old.map(r => r.id === selected.id ? { ...r, history, refundedAmount: r.refundedAmount + result.amount } : r));
          setNote(result); setSelected(null); setReason(""); setConfirmed(false); setMessage("Return recorded.");
        } catch (e) { setMessage(e instanceof Error ? e.message : "Could not record return."); }
      })}>Record return</button><button onClick={() => setSelected(null)}>Cancel</button></div>
    </section>}
    {rows.filter(r => `${r.number} ${r.customer}`.toLowerCase().includes(query.toLowerCase())).map(r => <button key={r.id} className="rounded-xl bg-white p-4 text-left" onClick={() => { setSelected(r); setQuantities({}); setConfirmed(false); setReason(""); setMethod("other"); }}>
      <b>{r.number}</b><span className="block text-sm">{r.customer} · ₹{r.total.toLocaleString("en-IN")} · Refunded ₹{r.refundedAmount.toLocaleString("en-IN")}</span></button>)}
    <style jsx global>{`@media print { body * { visibility: hidden !important; } #credit-note, #credit-note * { visibility: visible !important; } #credit-note { position: absolute; top: 0; left: 0; width: 100%; } }`}</style>
  </div>;
}
