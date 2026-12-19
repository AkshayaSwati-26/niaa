"use client";
import { useState, useTransition } from "react";
import { recordPosReturn } from "@/app/admin/returns/actions";
type Sale = { id: string; number: string; customer: string; total: number; createdAt: Date; items: { title: string; qty: number }[] };
export default function ReturnsDesk({ initial }: { initial: Sale[] }) {
  const [rows, setRows] = useState(initial), [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Sale | null>(null), [reason, setReason] = useState("");
  const [restock, setRestock] = useState(true), [confirmed, setConfirmed] = useState(false);
  const [note, setNote] = useState<Awaited<ReturnType<typeof recordPosReturn>> | null>(null), [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
  return <div className="grid gap-4 text-[#4A1230]"><h1 className="font-serif text-4xl">POS returns</h1>
    <p>Record a full return after refunding the customer. This does not transfer funds.</p>
    {message && <p role="status">{message}</p>}
    {note && <section id="credit-note" className="rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Credit note</h2><p>{note.creditNote}</p><p>Sale {note.number}</p><p>Refund ₹{note.amount.toLocaleString("en-IN")}</p><button className={field + " print:hidden"} onClick={() => window.print()}>Print credit note</button></section>}
    <input className={field} placeholder="Filter recent sales" value={query} onChange={e => setQuery(e.target.value)} />
    {selected && <section className="grid gap-3 rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Return {selected.number}</h2>
      {selected.items.map((item, i) => <p key={i}>{item.title} × {item.qty}</p>)}
      <label className="grid gap-1">Reason<textarea className={field} value={reason} onChange={e => setReason(e.target.value)} /></label>
      <label className="flex gap-2"><input type="checkbox" checked={restock} onChange={e => setRestock(e.target.checked)} />Return items to stock</label>
      <label className="flex gap-2"><input type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />Refund has been completed</label>
      <div className="flex gap-3"><button disabled={pending || !confirmed || reason.trim().length < 3} className="rounded-lg bg-[#4A1230] px-4 py-2 text-white disabled:opacity-40" onClick={() => start(async () => {
        try { const result = await recordPosReturn(selected.id, reason, restock, confirmed); setNote(result); setRows(old => old.filter(r => r.id !== selected.id)); setSelected(null); setReason(""); setConfirmed(false); setMessage("Return recorded."); }
        catch (e) { setMessage(e instanceof Error ? e.message : "Could not record return."); }
      })}>Record return</button><button onClick={() => setSelected(null)}>Cancel</button></div>
    </section>}
    {rows.filter(r => `${r.number} ${r.customer}`.toLowerCase().includes(query.toLowerCase())).map(r => <button key={r.id} className="rounded-xl bg-white p-4 text-left" onClick={() => { setSelected(r); setConfirmed(false); setReason(""); }}><b>{r.number}</b><span className="block text-sm">{r.customer} · ₹{r.total.toLocaleString("en-IN")}</span></button>)}
    <style jsx global>{`@media print { body * { visibility: hidden !important; } #credit-note, #credit-note * { visibility: visible !important; } #credit-note { position: absolute; top: 0; left: 0; width: 100%; } }`}</style>
  </div>;
}
