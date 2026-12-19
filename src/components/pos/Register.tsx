"use client";

import Link from "next/link";
import { useEffect, useState, useTransition } from "react";
import { registerState, searchRegister, startRegister, finishRegister, submitRegisterSale, saveRegisterBill, resumeRegisterBill, registerReport } from "@/app/pos/actions";

type Variant = Awaited<ReturnType<typeof searchRegister>>[number];
type Shift = Awaited<ReturnType<typeof registerState>>;
type Line = { variant: Variant; qty: number };
type Tender = { provider: "cash" | "upi_qr" | "card" | "store_credit"; method: "cash" | "upi" | "card" | "store_credit"; amount: number; reference?: string };
const input = "rounded-lg border border-[#4A1230]/25 bg-white px-3 py-2 text-[#4A1230]";
const button = "rounded-lg bg-[#4A1230] px-4 py-2 font-medium text-white disabled:opacity-40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C2457A]";
const secondary = "rounded-lg border border-[#4A1230]/25 bg-white px-4 py-2 text-[#4A1230] disabled:opacity-40";
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function Register({ staffName }: { staffName: string }) {
  const [shift, setShift] = useState<Shift>(null);
  const [variants, setVariants] = useState<Variant[]>([]);
  const [lines, setLines] = useState<Line[]>([]);
  const [query, setQuery] = useState("");
  const [opening, setOpening] = useState(0);
  const [counted, setCounted] = useState(0);
  const [customer, setCustomer] = useState("");
  const [phone, setPhone] = useState("");
  const [buyerGstin, setBuyerGstin] = useState("");
  const [supplyCode, setSupplyCode] = useState("");
  const [supplyName, setSupplyName] = useState("");
  const [method, setMethod] = useState<Tender["method"]>("cash");
  const [reference, setReference] = useState("");
  const [upiReference, setUpiReference] = useState("");
  const [cash, setCash] = useState("");
  const [split, setSplit] = useState(false);
  const [secondAmount, setSecondAmount] = useState(0);
  const [message, setMessage] = useState("");
  const [receipt, setReceipt] = useState<{ id: string; number: string; total: number; invoiceNumber: string | null; lines: Line[] } | null>(null);
  const [report, setReport] = useState<Awaited<ReturnType<typeof finishRegister>> | null>(null);
  const [online, setOnline] = useState(true);
  const [saleKey, setSaleKey] = useState("");
  const [pending, start] = useTransition();
  const total = lines.reduce((sum, line) => sum + line.variant.product.price * line.qty, 0);
  const run = (work: () => Promise<void>) => start(async () => {
    setMessage("");
    try { await work(); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not complete the request."); }
  });
  const refresh = async () => { setShift(await registerState()); };
  useEffect(() => {
    setOnline(navigator.onLine);
    const update = () => setOnline(navigator.onLine);
    window.addEventListener("online", update); window.addEventListener("offline", update);
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => { void registerState().then(setShift).catch(() => setMessage("Could not load your shift.")); setSaleKey(crypto.randomUUID()); }, []);
  useEffect(() => {
    const timer = setTimeout(() => { void searchRegister(query).then(setVariants).catch(() => setMessage("Product search is unavailable.")); }, 200);
    return () => clearTimeout(timer);
  }, [query]);
  function add(variant: Variant) {
    setReceipt(null);
    setLines(current => {
      const found = current.find(l => l.variant.id === variant.id);
      if (!variant.product.madeToOrder && (found?.qty || 0) >= variant.stock) return current;
      return found ? current.map(l => l.variant.id === variant.id ? { ...l, qty: l.qty + 1 } : l) : [...current, { variant, qty: 1 }];
    });
  }
  async function pay() {
    if (!shift || !online || !lines.length) return;
    const methodTender = (m: Tender["method"], amount: number): Tender => ({ method: m, provider: m === "upi" ? "upi_qr" : m, amount, ...(reference ? { reference } : {}) });
    const first = split ? total - secondAmount : total;
    if (first <= 0 || (split && secondAmount <= 0)) { setMessage("Enter a valid split amount."); return; }
    if (method === "cash" && cash && Number(cash) < first) { setMessage("Cash received is less than the cash portion."); return; }
    if (method !== "cash" && !reference.trim()) { setMessage("Enter the payment reference."); return; }
    if (split && !upiReference.trim()) { setMessage("Enter the UPI reference for the split payment."); return; }
    const tenders = [methodTender(method, first), ...(split ? [{ ...methodTender("upi", secondAmount), reference: upiReference.trim() }] : [])];
    if ((supplyCode && !supplyName.trim()) || (supplyName && !supplyCode)) { setMessage("Enter both the place of supply name and code."); return; }
    const order = await submitRegisterSale({ shiftId: shift.id, saleKey, customer, phone, buyerGstin: buyerGstin.trim() || undefined, supplyCode: supplyCode || undefined, supplyName: supplyName.trim() || undefined, lines: lines.map(l => ({ variantId: l.variant.id, qty: l.qty })), tenders });
    setReceipt({ ...order, lines }); setLines([]); setCash(""); setReference(""); setUpiReference(""); setSplit(false); setCustomer(""); setPhone(""); setBuyerGstin(""); setSupplyCode(""); setSupplyName(""); setSaleKey(crypto.randomUUID());
    setVariants(await searchRegister(query)); setMessage("Sale completed.");
  }
  return <main className="min-h-screen bg-[#FBF6EE] p-4 text-[#4A1230] md:p-8">
    <header className="mb-6 flex flex-wrap items-center gap-4 border-b border-[#4A1230]/15 pb-4">
      <div className="mr-auto"><p className="text-xs uppercase tracking-widest text-[#865B28]">Niaa Boutique</p><h1 className="font-serif text-4xl">Point of sale</h1></div>
      <span className="text-sm">{staffName}</span><Link href="/admin" className={secondary}>Admin</Link>
    </header>
    {!online && <p role="alert" className="mb-4 rounded-lg bg-amber-100 p-3 text-amber-950">You are offline. Billing is paused until the connection returns.</p>}
    {message && <p role="status" className="mb-4 rounded-lg bg-white p-3">{message}</p>}
    {!shift ? <section className="max-w-md rounded-2xl bg-white p-6 shadow-sm"><h2 className="font-serif text-2xl">Open a shift</h2>
      <label className="mt-4 grid gap-2">Opening cash (₹)<input type="number" min="0" value={opening} onChange={e => setOpening(Number(e.target.value))} className={input} /></label>
      <button disabled={pending || !online} className={button + " mt-4"} onClick={() => run(async () => { await startRegister(opening); await refresh(); })}>Open register</button>
    </section> : <>
      <section className="mb-5 flex flex-wrap items-center gap-3 rounded-xl bg-white p-4">
        <span className="mr-auto text-sm">Shift opened {new Date(shift.openedAt).toLocaleString("en-IN")}</span>
        <button className={secondary} disabled={pending} onClick={() => run(async () => { const r = await registerReport(shift.id); setReport(r); setCounted(r.expectedCash); })}>Shift report</button>
        <input aria-label="Counted cash" type="number" min="0" value={counted} onChange={e => setCounted(Number(e.target.value))} className={input + " w-32"} />
        <button disabled={pending || !online} className={secondary} onClick={() => run(async () => { const r = await finishRegister(shift.id, counted); setReport(r); setShift(null); setMessage("Shift closed."); })}>Close shift</button>
      </section>
      <div className="grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Find an item</h2>
          <input autoComplete="off" aria-label="Search name, SKU or barcode" placeholder="Search name, SKU or barcode" value={query} onChange={e => setQuery(e.target.value)} className={input + " mt-3 w-full"} />
          <div className="mt-4 grid max-h-[55vh] gap-2 overflow-auto">{variants.map(v => <button key={v.id} disabled={!v.stock && !v.product.madeToOrder} onClick={() => add(v)} className="flex justify-between gap-3 rounded-lg border border-[#4A1230]/15 p-3 text-left hover:bg-[#FBF6EE] disabled:opacity-40"><span><b>{v.product.title}</b><small className="block">{v.size} · {v.sku}</small></span><span className="text-right">{rupees(v.product.price)}<small className="block">{v.product.madeToOrder ? "Made to order" : `${v.stock} available`}</small></span></button>)}</div>
        </section>
        <section className="rounded-2xl bg-white p-5 shadow-sm"><h2 className="font-serif text-2xl">Current bill</h2>
          <div className="my-4 grid gap-2 sm:grid-cols-2"><input placeholder="Customer name (optional)" value={customer} onChange={e => setCustomer(e.target.value)} className={input} /><input placeholder="Phone (optional)" value={phone} onChange={e => setPhone(e.target.value)} className={input} /></div>
          <details className="mb-4"><summary>GST invoice details</summary><div className="mt-2 grid gap-2">
            <input aria-label="Recipient GSTIN" placeholder="Recipient GSTIN (optional)" maxLength={15} value={buyerGstin} onChange={e => setBuyerGstin(e.target.value.toUpperCase())} className={input} />
            <input aria-label="Place of supply state" placeholder="Place of supply state (optional)" value={supplyName} onChange={e => setSupplyName(e.target.value)} className={input} />
            <input aria-label="Place of supply state code" placeholder="State code (optional)" maxLength={2} value={supplyCode} onChange={e => setSupplyCode(e.target.value)} className={input} />
          </div></details>
          {lines.length === 0 && <p className="text-sm opacity-70">Add an item from the search results.</p>}
          {lines.map(l => <div key={l.variant.id} className="flex items-center gap-3 border-b border-[#4A1230]/10 py-3"><span className="mr-auto">{l.variant.product.title} · {l.variant.size}</span><button aria-label="Remove one" className={secondary} onClick={() => setLines(lines.flatMap(x => x !== l ? [x] : x.qty > 1 ? [{ ...x, qty: x.qty - 1 }] : []))}>−</button>{l.qty}<button aria-label="Add one" className={secondary} onClick={() => add(l.variant)}>+</button></div>)}
          <p className="my-4 text-xl font-semibold">Total {rupees(total)}</p>
          <label className="grid gap-2">Payment method<select value={method} onChange={e => setMethod(e.target.value as Tender["method"])} className={input}>{["cash", "upi", "card", "store_credit"].map(m => <option key={m} value={m}>{m.replace("_", " ")}</option>)}</select></label>
          {method === "cash" ? <label className="mt-3 grid gap-2">Cash received (₹)<input type="number" min="0" value={cash} onChange={e => setCash(e.target.value)} className={input} /></label> : <label className="mt-3 grid gap-2">Payment reference<input value={reference} onChange={e => setReference(e.target.value)} className={input} /></label>}
          <label className="mt-3 flex gap-2"><input type="checkbox" checked={split} onChange={e => setSplit(e.target.checked)} /> Split with UPI</label>
          {split && <><label className="mt-3 grid gap-2">UPI amount (₹)<input type="number" min="1" value={secondAmount} onChange={e => setSecondAmount(Number(e.target.value))} className={input} /></label><label className="mt-3 grid gap-2">UPI reference<input value={upiReference} onChange={e => setUpiReference(e.target.value)} className={input} /></label></>}
          <div className="mt-4 flex flex-wrap gap-2"><button disabled={!lines.length || pending || !online} className={button} onClick={() => run(pay)}>Complete sale</button>
            <button disabled={!lines.length || pending || !online} className={secondary} onClick={() => run(async () => { await saveRegisterBill(shift.id, customer || "Held bill", lines.map(l => ({ variantId: l.variant.id, qty: l.qty }))); setLines([]); await refresh(); setMessage("Bill held."); })}>Hold bill</button></div>
          {shift.drafts.map(d => <button key={d.id} disabled={pending || lines.length > 0} className="mt-2 block text-sm underline disabled:opacity-40" onClick={() => run(async () => { setLines(await resumeRegisterBill(shift.id, d.id)); await refresh(); })}>Resume {d.label}</button>)}
        </section>
      </div>
    </>}
    {report && <section className="mt-5 rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Shift report</h2><p>Expected cash {rupees(report.expectedCash)}</p>{report.shift.countedCash !== null && <p>Counted cash {rupees(report.shift.countedCash)}</p>}{Object.entries(report.totals).map(([key, amount]) => <p key={key}>{key} · {rupees(amount)}</p>)}</section>}
    <style jsx global>{`@media print { body * { visibility: hidden !important; } #pos-receipt, #pos-receipt * { visibility: visible !important; } #pos-receipt { position: absolute; left: 0; top: 0; width: 100%; } .receipt-print-button { display: none !important; } }`}</style>
    {receipt && <section id="pos-receipt" className="mt-5 rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">Niaa Boutique · Receipt</h2><p>{receipt.invoiceNumber || receipt.number}</p>{receipt.lines.map(l => <p key={l.variant.id}>{l.variant.product.title} · {l.variant.size} × {l.qty} · {rupees(l.variant.product.price * l.qty)}</p>)}<p className="font-semibold">Total {rupees(receipt.total)}</p><button className={secondary + " receipt-print-button mt-3"} onClick={() => window.print()}>Print receipt</button></section>}
  </main>;
}
