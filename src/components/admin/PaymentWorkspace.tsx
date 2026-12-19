"use client";
import { useState, useTransition } from "react";
import { reviewPayment, savePaymentSettings } from "@/app/admin/payments/actions";
import type { PaymentSettings } from "@/lib/payments/providers";

type Row = { id: string; number: string; customer: string; total: number; createdAt: Date; payments: { id: string; reference: string | null; amount: number; method: string }[] };
const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
export default function PaymentWorkspace({ settings, queue, canReview }: { settings: PaymentSettings | null; queue: Row[]; canReview: boolean }) {
  const [form, setForm] = useState(settings);
  const [rows, setRows] = useState(queue);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  function run(work: () => Promise<void>) {
    start(async () => { try { await work(); } catch (e) { setMessage(e instanceof Error ? e.message : "Request failed."); } });
  }
  return <div className="grid gap-5 text-[#4A1230]"><h1 className="font-serif text-4xl">Payments</h1>
    {message && <p role="status" className="rounded-lg bg-white p-3">{message}</p>}
    {form && <section className="grid gap-3 rounded-2xl bg-white p-5"><h2 className="font-serif text-2xl">Payment settings</h2>
      <div className="grid gap-3 sm:grid-cols-2">{([["upiEnabled","UPI QR"],["codEnabled","Cash on delivery"],["payAtStoreEnabled","Pay at store"],["razorpayEnabled","Razorpay"],["upiUseTr","Include transaction reference"]] as const).map(([key, label]) => <label key={key} className="flex gap-2"><input type="checkbox" checked={form[key]} onChange={e => setForm({ ...form, [key]: e.target.checked })} />{label}</label>)}</div>
      <div className="grid gap-3 sm:grid-cols-2">{([["upiId","UPI ID"],["payeeName","Payee name"]] as const).map(([key,label]) => <label key={key} className="grid gap-1">{label}<input className={field} value={form[key]} onChange={e => setForm({ ...form, [key]: e.target.value })} /></label>)}
      {([["upiHoldMinutes","UPI hold minutes"],["codFee","COD fee ₹"],["codMax","COD maximum ₹ (0 = no limit)"]] as const).map(([key,label]) => <label key={key} className="grid gap-1">{label}<input type="number" min={key === "upiHoldMinutes" ? 5 : 0} className={field} value={form[key]} onChange={e => setForm({ ...form, [key]: Number(e.target.value) })} /></label>)}</div>
      <button disabled={pending} className="w-fit rounded-lg bg-[#4A1230] px-4 py-2 text-white" onClick={() => run(async () => { await savePaymentSettings(form); setMessage("Payment settings saved."); })}>Save settings</button>
      <p className="text-sm">Checkout integration is pending. These settings are saved for the payment provider flow.</p>
    </section>}
    {canReview && <section className="grid gap-3 rounded-2xl bg-white p-5"><h2 className="font-serif text-2xl">UPI verification queue</h2>
      {!rows.length && <p>No submitted payments awaiting review.</p>}
      {rows.map(row => <article key={row.id} className="rounded-lg border border-[#4A1230]/15 p-3"><b>{row.number} · {row.customer}</b><p>Order ₹{row.total.toLocaleString("en-IN")}</p>
        {row.payments.map(p => <p key={p.id} className="text-sm">{p.method} · {p.reference} · ₹{p.amount.toLocaleString("en-IN")}</p>)}
        <div className="mt-3 flex gap-3">{([true,false] as const).map(accept => <button key={String(accept)} disabled={pending || !row.payments.length} className={field} onClick={() => run(async () => { await reviewPayment(row.id, accept); setRows(current => current.filter(r => r.id !== row.id)); setMessage(accept ? "Payment confirmed." : "Payment rejected."); })}>{accept ? "Confirm received" : "Reject"}</button>)}</div>
      </article>)}
    </section>}
  </div>;
}
