"use client";
import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { submitUpiReference } from "@/app/pay/[orderNumber]/actions";

export default function UpiPayment({ orderNumber, total, status, expiresAt, link, qr }: { orderNumber: string; total: number; status: string; expiresAt: string; link: string; qr: string }) {
  const router = useRouter();
  const [remaining, setRemaining] = useState<number | null>(null), [reference, setReference] = useState(""), [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  useEffect(() => {
    const tick = () => setRemaining(Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 1000)));
    tick(); const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [expiresAt]);
  useEffect(() => {
    if (["PAID", "PROCESSING", "SHIPPED", "DELIVERED"].includes(status)) { router.replace(`/order?n=${encodeURIComponent(orderNumber)}`); return; }
    if (status !== "PENDING_PAYMENT" && status !== "PAYMENT_SUBMITTED") return;
    const timer = setInterval(() => router.refresh(), 10000);
    return () => clearInterval(timer);
  }, [status, orderNumber, router]);
  return <section className="grid gap-5 rounded-2xl border border-gold/30 bg-pearl p-6 text-plum shadow-lg">
    <p className="text-xs uppercase tracking-widest">Niaa Boutique · {orderNumber}</p>
    <h1 className="font-serif text-4xl">UPI payment</h1>
    <p className="text-2xl font-semibold">₹{total.toLocaleString("en-IN")}</p>
    {status === "PAYMENT_SUBMITTED" ? <p role="status">Your reference is awaiting verification. This page will update automatically.</p>
      : status !== "PENDING_PAYMENT" || !qr || remaining === 0 ? <p role="status">This payment window has ended. Please contact the boutique for help.</p>
      : <>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={qr} alt="UPI payment QR code" className="mx-auto w-56 rounded-lg bg-white p-2" />
        <a href={link} className="text-center underline">Open UPI app</a>
        <p className="text-center text-sm">Time remaining {remaining === null ? "…" : `${Math.floor(remaining / 60)}:${String(remaining % 60).padStart(2, "0")}`}</p>
        <form className="grid gap-3" onSubmit={e => { e.preventDefault(); start(async () => {
          try { await submitUpiReference(orderNumber, reference); setMessage("Reference submitted."); router.refresh(); }
          catch (error) { setMessage(error instanceof Error ? error.message : "Could not submit reference."); }
        }); }}>
          <label className="grid gap-1">12-digit UPI reference<input className="rounded-lg border border-plum/30 bg-white px-3 py-2" inputMode="numeric" pattern="[0-9]{12}" required value={reference} onChange={e => setReference(e.target.value)} /></label>
          <button disabled={pending} className="rounded-full bg-plum px-5 py-3 text-pearl">Submit reference</button>
        </form>
      </>}
    {message && <p role="status">{message}</p>}
    <Link href="/account" className="text-sm underline">Back to account</Link>
  </section>;
}
