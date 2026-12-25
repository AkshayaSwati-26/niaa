"use client";

import { useEffect, useState } from "react";
import { collectRegisterCustom, registerCashMovement, registerCustomOrders } from "@/app/pos/actions";
import { field, money, primary, secondary } from "./types";

type CustomOrder = Awaited<ReturnType<typeof registerCustomOrders>>[number];
export default function CounterTools({ shiftId, onClose, onSaved }: { shiftId: string; onClose: () => void; onSaved: (message: string) => void }) {
  const [tab, setTab] = useState<"custom" | "cash">("custom");
  const [orders, setOrders] = useState<CustomOrder[] | null>(null);
  const [selected, setSelected] = useState("");
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState<"cash" | "upi" | "card">("cash");
  const [reference, setReference] = useState("");
  const [reason, setReason] = useState("");
  const [direction, setDirection] = useState<"in" | "out">("in");
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const order = orders?.find(o => o.id === selected);
  useEffect(() => {
    setKey(crypto.randomUUID());
    let active = true;
    void registerCustomOrders().then(rows => { if (active) setOrders(rows); })
      .catch(() => { if (active) setError("Could not load custom orders."); });
    return () => { active = false; };
  }, []);
  async function save() {
    if (busy || !key) return;
    const value = Number(amount);
    if (!Number.isSafeInteger(value) || value <= 0) { setError("Enter a positive whole rupee amount."); return; }
    setError(""); setBusy(true);
    try {
      if (tab === "custom") {
        if (!order || value > order.details.quote - order.details.advance) throw new Error("Choose an order and enter an amount within its balance.");
        if (method !== "cash" && !reference.trim()) throw new Error("Enter the payment reference.");
        await collectRegisterCustom({ shiftId, enquiryId: order.id, key, amount: value, method, reference: reference.trim() || undefined });
        onSaved("Custom-order payment recorded.");
      } else {
        if (reason.trim().length < 3) throw new Error("Enter a reason for the drawer movement.");
        await registerCashMovement(shiftId, key, direction === "in" ? value : -value, reason);
        onSaved("Cash movement recorded.");
      }
    } catch (e) { setError(e instanceof Error ? e.message : "Could not record the entry."); }
    finally { setBusy(false); }
  }
  return <div className="fixed inset-0 z-50 grid place-items-center bg-[#4A1230]/45 p-4" onClick={() => !busy && onClose()}>
    <section role="dialog" aria-modal="true" aria-label="Counter tools" onClick={e => e.stopPropagation()}
      className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#FBF6EE] p-5 text-[#4A1230] shadow-xl">
      <div className="flex items-center justify-between"><h2 className="font-serif text-3xl">Counter tools</h2>
        <button className={secondary} disabled={busy} onClick={onClose}>Close</button></div>
      <div className="my-4 flex gap-2">{(["custom", "cash"] as const).map(t => <button key={t} aria-pressed={tab === t}
        className={tab === t ? primary : secondary} onClick={() => { setTab(t); setAmount(""); setError(""); }}>
        {t === "custom" ? "Tailoring payment" : "Cash in / out"}</button>)}</div>
      <div className="grid gap-3">
        {tab === "custom" ? <>
          <label className="grid gap-1">Custom order<select className={field} value={selected} onChange={e => { setSelected(e.target.value); setAmount(""); }}>
            <option value="">{orders === null ? "Loading orders…" : orders.length ? "Select an order" : "No outstanding orders"}</option>
            {orders?.map(o => <option key={o.id} value={o.id}>{o.name} · {o.details.title}</option>)}
          </select></label>
          {order && <p className="text-sm">Outstanding · {money(order.details.quote - order.details.advance)}</p>}
          <label className="grid gap-1">Payment method<select className={field} value={method} onChange={e => setMethod(e.target.value as typeof method)}>
            <option value="cash">Cash</option><option value="upi">UPI</option><option value="card">Card</option></select></label>
          {method !== "cash" && <label className="grid gap-1">Payment reference<input className={field} value={reference} onChange={e => setReference(e.target.value)} /></label>}
        </> : <>
          <label className="grid gap-1">Movement<select className={field} value={direction} onChange={e => setDirection(e.target.value as typeof direction)}>
            <option value="in">Cash in</option><option value="out">Cash out</option></select></label>
          <label className="grid gap-1">Reason<input className={field} value={reason} onChange={e => setReason(e.target.value)} /></label>
        </>}
        <label className="grid gap-1">Amount (₹)<input className={field} type="number" min="1" step="1" value={amount} onChange={e => setAmount(e.target.value)} /></label>
        {error && <p role="alert" className="text-[#84264c]">{error}</p>}
        <button className={primary} disabled={busy} onClick={() => void save()}>{busy ? "Recording…" : "Confirm recorded payment / movement"}</button>
      </div>
    </section>
  </div>;
}
