"use client";

import { useEffect, useState } from "react";
import { registerUpiQr } from "@/app/pos/actions";
import { field, money, primary, secondary, type Method } from "./types";

export type Tender = { method: Method; provider: "cash" | "upi_qr" | "card"; amount: number; reference?: string };

export default function PaymentSheet({ total, billReference, onClose, onConfirm, busy, error }: {
  total: number; billReference: string; onClose: () => void; onConfirm: (tenders: Tender[]) => void; busy: boolean; error: string;
}) {
  const [method, setMethod] = useState<Method>("cash");
  const [split, setSplit] = useState(false);
  const [upiAmount, setUpiAmount] = useState("");
  const [cash, setCash] = useState(String(total));
  const [reference, setReference] = useState("");
  const [upiRef, setUpiRef] = useState("");
  const [qr, setQr] = useState<string | null>(null);
  const [localError, setLocalError] = useState("");
  const first = split ? total - Number(upiAmount) : total;
  const qrAmount = split ? Number(upiAmount) : method === "upi" ? total : 0;
  useEffect(() => {
    let current = true;
    setQr(null);
    if (Number.isSafeInteger(qrAmount) && qrAmount > 0) {
      void registerUpiQr(qrAmount, billReference).then(value => { if (current) setQr(value); }).catch(() => {});
    }
    return () => { current = false; };
  }, [qrAmount, billReference]);
  function confirm() {
    setLocalError("");
    if (!Number.isSafeInteger(first) || first <= 0 || (split && (!Number.isSafeInteger(Number(upiAmount)) || Number(upiAmount) <= 0))) {
      setLocalError("Enter a valid split amount."); return;
    }
    if (method === "cash" && (!Number.isFinite(Number(cash)) || Number(cash) < first)) {
      setLocalError("Cash received is less than the amount due."); return;
    }
    if (method !== "cash" && !reference.trim() || split && !upiRef.trim()) {
      setLocalError("Enter the payment reference."); return;
    }
    const tender: Tender = { method, provider: method === "upi" ? "upi_qr" : method, amount: first,
      ...(method !== "cash" ? { reference: reference.trim() } : {}) };
    onConfirm([tender, ...(split ? [{ method: "upi" as const, provider: "upi_qr" as const, amount: Number(upiAmount), reference: upiRef.trim() }] : [])]);
  }
  return <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-[#4A1230]/45 p-4" onClick={onClose}>
    <section role="dialog" aria-modal="true" aria-label="Payment sheet" onClick={e => e.stopPropagation()}
      className="max-h-[92svh] w-full max-w-lg overflow-y-auto rounded-2xl bg-[#FBF6EE] p-5 text-[#4A1230] shadow-xl">
      <div className="flex items-start justify-between"><div><p className="text-xs uppercase tracking-widest">Payment</p>
        <h2 className="font-serif text-4xl">{money(total)}</h2></div>
        <button className={secondary} onClick={onClose} disabled={busy} autoFocus>Close</button></div>
      <div className="my-4 grid grid-cols-3 gap-2">{(["cash", "upi", "card"] as const).map(m =>
        <button key={m} className={method === m ? primary : secondary} onClick={() => { setMethod(m); if (m === "upi") setSplit(false); setReference(""); setLocalError(""); }}
          aria-pressed={method === m}>{m.toUpperCase()}</button>)}</div>
      <label className="mb-3 flex min-h-11 items-center gap-3"><input type="checkbox" checked={split} disabled={method === "upi"}
        onChange={e => setSplit(e.target.checked)} /> Split with UPI</label>
      {method === "upi" && split && <p className="text-sm">Choose cash or card for a split.</p>}
      {split && <label className="mb-3 grid gap-1">UPI portion (₹)<input type="number" min="1" className={field} value={upiAmount} onChange={e => setUpiAmount(e.target.value)} /></label>}
      <p className="mb-2 text-sm">First payment · {money(Math.max(0, first || 0))}</p>
      {method === "cash" ? <><label className="grid gap-1">Cash received (₹)
        <input inputMode="numeric" className={field} value={cash} onChange={e => setCash(e.target.value.replace(/\D/g, ""))} /></label>
        <div className="my-2 flex flex-wrap gap-2"><button className={secondary} onClick={() => setCash(String(Math.max(0, first)))}>Exact</button>
          {[500, 1000, 2000].filter(n => n >= first).map(n => <button key={n} className={secondary} onClick={() => setCash(String(n))}>{money(n)}</button>)}</div>
        <div className="grid grid-cols-3 gap-2">{["1","2","3","4","5","6","7","8","9","Clear","0","⌫"].map(k =>
          <button key={k} className={secondary} onClick={() => setCash(v => k === "Clear" ? "" : k === "⌫" ? v.slice(0,-1) : (v + k).replace(/^0+(?=\d)/,""))}>{k}</button>)}</div>
        <p className="mt-3 font-medium">Change due · {money(Math.max(0, Number(cash) - first))}</p></> :
        method === "card" ? <label className="grid gap-1">Card reference<input className={field} value={reference} onChange={e => setReference(e.target.value)} /></label> : null}
      {qrAmount > 0 && <div className="mt-4 grid gap-2">
        {qr ? <img src={qr} alt="UPI payment QR" className="h-40 w-40 rounded-lg bg-white" /> : <p className="text-sm">UPI QR appears when enabled in payment settings.</p>}
        <label className="grid gap-1">UPI reference<input className={field} value={split ? upiRef : reference}
          onChange={e => split ? setUpiRef(e.target.value) : setReference(e.target.value)} /></label>
      </div>}
      {(localError || error) && <p role="alert" className="mt-3 text-[#84264c]">{localError || error}</p>}
      <button className={primary + " mt-4 w-full"} disabled={busy || !Number.isSafeInteger(first) || first <= 0} onClick={() => {
        if (method === "upi" && split) { setLocalError("Choose cash or card for a split."); return; }
        confirm();
      }}>{busy ? "Completing sale…" : "Confirm received payment"}</button>
    </section>
  </div>;
}
