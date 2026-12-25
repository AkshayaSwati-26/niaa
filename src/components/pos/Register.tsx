"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { registerState, startRegister, finishRegister, registerReport, submitRegisterSale, saveRegisterBill, resumeRegisterBill, previewRegisterBill, discardRegisterBill } from "@/app/pos/actions";
import CatalogPanel from "./CatalogPanel";
import BillPanel, { emptyDetails } from "./BillPanel";
import PaymentSheet, { type Tender } from "./PaymentSheet";
import ReceiptPanel from "./ReceiptPanel";
import CounterTools from "./CounterTools";
import { field, money, paise, primary, secondary, type BillLine, type BillPreview, type Sale, type Shift, type Variant } from "./types";

type Report = Awaited<ReturnType<typeof registerReport>>;
export default function Register({ staffName }: { staffName: string }) {
  const [shift, setShift] = useState<Shift | null>(null);
  const [loaded, setLoaded] = useState(false);
  const [lines, setLines] = useState<BillLine[]>([]);
  const [details, setDetails] = useState(emptyDetails);
  const [discount, setDiscount] = useState(0);
  const [coupon, setCoupon] = useState("");
  const [opening, setOpening] = useState("0");
  const [counted, setCounted] = useState("");
  const [online, setOnline] = useState(true);
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);
  const [help, setHelp] = useState(false);
  const [toolsOpen, setToolsOpen] = useState(false);
  const [report, setReport] = useState<Report | null>(null);
  const [sale, setSale] = useState<Sale | null>(null);
  const [saleKey, setSaleKey] = useState("");
  const [message, setMessage] = useState("");
  const [preview, setPreview] = useState<{ key: string; data: BillPreview } | null>(null);
  const search = useRef<HTMLInputElement>(null);
  const working = useRef(false);
  const payload = useMemo(() => ({
    lines: lines.map(l => ({ variantId: l.variant.id, qty: l.qty, discount: l.discount })),
    billDiscount: discount, coupon: coupon || undefined,
    supplyCode: details.supplyCode || undefined, supplyName: details.supplyName || undefined,
  }), [lines, discount, coupon, details.supplyCode, details.supplyName]);
  const key = JSON.stringify(payload);
  const currentPreview = preview?.key === key ? preview.data : null;
  const total = currentPreview ? currentPreview.subtotal - currentPreview.discount : 0;
  const ready = online && !busy && !!shift && !!currentPreview && total > 0;

  const run = useCallback(async (work: () => Promise<void>) => {
    if (working.current) return;
    working.current = true; setBusy(true); setMessage("");
    try { await work(); }
    catch (error) { setMessage(error instanceof Error ? error.message : "The request could not be completed."); }
    finally { working.current = false; setBusy(false); }
  }, []);
  useEffect(() => {
    const update = () => setOnline(navigator.onLine);
    update(); window.addEventListener("online", update); window.addEventListener("offline", update);
    setSaleKey(crypto.randomUUID());
    void registerState().then(setShift).catch(() => setMessage("Could not load the shift.")).finally(() => setLoaded(true));
    return () => { window.removeEventListener("online", update); window.removeEventListener("offline", update); };
  }, []);
  useEffect(() => {
    if (!lines.length || !online || !!details.supplyCode !== !!details.supplyName) return;
    let current = true;
    const timer = setTimeout(() => {
      void previewRegisterBill(payload).then(data => { if (current) { setPreview({ key, data }); setMessage(""); } })
        .catch(error => { if (current) { setPreview(null); setMessage(error instanceof Error ? error.message : "Could not calculate the bill."); } });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [payload, key, lines.length, online, details.supplyCode, details.supplyName]);
  function add(variant: Variant) {
    setSale(null);
    setLines(old => {
      const found = old.find(l => l.variant.id === variant.id);
      if (!variant.product.madeToOrder && (found?.qty || 0) >= variant.stock) return old;
      return found ? old.map(l => l === found ? { ...l, qty: l.qty + 1 } : l) : [...old, { variant, qty: 1, discount: 0 }];
    });
  }
  function clearBill() {
    setLines([]); setDetails(emptyDetails); setDiscount(0); setCoupon(""); setPreview(null);
    setSaleKey(crypto.randomUUID());
  }
  function hold() {
    if (!shift || !ready) return;
    void run(async () => {
      await saveRegisterBill(shift.id, details.customer || "Held bill", payload.lines, { ...details, billDiscount: discount, coupon });
      clearBill(); setShift(await registerState()); setMessage("Bill held.");
    });
  }
  function resume(id: string) {
    if (!shift || lines.length) return;
    void run(async () => {
      const draft = await resumeRegisterBill(shift.id, id);
      setLines(draft.lines); setSale(null);
      if (draft.details) {
        const { billDiscount, coupon: code, ...rest } = draft.details;
        setDetails(rest); setDiscount(billDiscount); setCoupon(code);
      }
      setShift(await registerState());
    });
  }
  function pay(tenders: Tender[]) {
    if (!shift || !ready || !saleKey) return;
    void run(async () => {
      const completed = await submitRegisterSale({ shiftId: shift.id, saleKey, ...payload,
        ...details, supplyCode: details.supplyCode || undefined, supplyName: details.supplyName || undefined,
        buyerGstin: details.buyerGstin || undefined, tenders });
      setSale(completed); setPaying(false); clearBill(); setShift(await registerState());
    });
  }
  useEffect(() => {
    const keydown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !busy) { setPaying(false); setHelp(false); setReport(null); setToolsOpen(false); }
      if (toolsOpen || paying || report || help) return;
      if (e.key === "F2") { e.preventDefault(); search.current?.focus(); }
      if (e.key === "F4" && ready && !paying) { e.preventDefault(); setPaying(true); }
      if (e.ctrlKey && e.key.toLowerCase() === "h" && ready && !paying) { e.preventDefault(); hold(); }
    };
    window.addEventListener("keydown", keydown);
    return () => window.removeEventListener("keydown", keydown);
  });
  return <main className="min-h-screen bg-[#FBF6EE] p-4 text-[#4A1230] md:p-6">
    <header className="mb-4 flex flex-wrap items-center gap-3 border-b border-[#4A1230]/15 pb-4">
      <img src="/brand/niaa-rose-gold.webp" alt="Niaa" className="h-12 w-20 object-contain" />
      <div className="mr-auto"><p className="text-xs uppercase tracking-widest">Counter register</p><h1 className="font-serif text-3xl">Point of sale</h1></div>
      <span className="rounded-full bg-[#F4D3D6] px-3 py-2 text-sm">{shift ? "Shift open" : "Shift closed"} · {staffName}</span>
      <span className={online ? "text-sm text-[#0E5A4A]" : "text-sm text-[#84264c]"}>{online ? "Online" : "Offline"}</span>
      <button className={secondary} onClick={() => setHelp(true)}>Shortcuts</button>
      <Link href="/admin/custom" className={secondary + " inline-flex items-center"}>Tailoring board</Link>
      <Link href="/admin/returns" className={secondary + " inline-flex items-center"}>Returns</Link>
      <Link href="/admin" className={secondary + " inline-flex items-center"}>Admin</Link>
    </header>
    {!online && <p role="alert" className="mb-4 rounded-xl bg-[#F4D3D6] p-3">Offline. Billing is paused until the connection returns.</p>}
    {message && <p role="status" className="mb-4 rounded-xl bg-white p-3">{message}</p>}
    {!loaded ? <p role="status">Loading register…</p> : !shift ?
      <section className="max-w-md rounded-2xl bg-white p-5"><h2 className="font-serif text-3xl">Open a shift</h2>
        <label className="mt-4 grid gap-2">Opening cash (₹)<input type="number" min="0" className={field} value={opening} onChange={e => setOpening(e.target.value)} /></label>
        <button className={primary + " mt-4"} disabled={busy || !online} onClick={() => void run(async () => {
          await startRegister(Number(opening)); setShift(await registerState());
        })}>Open register</button>
      </section> : <>
      <div className="mb-4 flex flex-wrap items-center gap-2 rounded-xl bg-[#F4D3D6]/55 p-3">
        <span className="mr-auto text-sm">Opened {new Date(shift.openedAt).toLocaleString("en-IN")}</span>
        <button className={secondary} disabled={busy || !online} onClick={() => setToolsOpen(true)}>Counter tools</button>
        <button className={secondary} disabled={busy || !online} onClick={() => void run(async () => setReport(await registerReport(shift.id)))}>Shift report</button>
        <input aria-label="Counted cash" type="number" min="0" placeholder="Counted cash ₹" className={field + " w-36"} value={counted} onChange={e => setCounted(e.target.value)} />
        <button className={secondary} disabled={busy || !online || !counted || !!lines.length || !!shift.drafts.length} onClick={() => void run(async () => {
          setReport(await finishRegister(shift.id, Number(counted))); setShift(null); setCounted(""); setMessage("Shift closed.");
        })}>Close shift</button>
      </div>
      {!!shift.drafts.length && <details className="mb-4 rounded-xl bg-white p-3"><summary className="cursor-pointer">Held bills ({shift.drafts.length})</summary>
        <div className="mt-2 flex flex-wrap gap-2">{shift.drafts.map(d => <div key={d.id} className="flex gap-2"><button className={secondary}
          disabled={busy || !online || !!lines.length} onClick={() => resume(d.id)}>Resume {d.label}</button>
          <button className={secondary} disabled={busy || !online} onClick={() => {
            if (window.confirm("Discard this held bill?")) void run(async () => {
              await discardRegisterBill(shift.id, d.id); setShift(await registerState()); setMessage("Held bill discarded.");
            });
          }}>Discard</button></div>)}</div><p className="mt-2 text-xs">Resolve held bills before closing the shift.</p></details>}
      <div className="grid items-start gap-4 lg:grid-cols-[1.6fr_1fr]">
        <CatalogPanel onAdd={add} searchRef={search} disabled={busy || !online} />
        <BillPanel lines={lines} setLines={setLines} details={details} setDetails={setDetails} discount={discount} setDiscount={setDiscount}
          coupon={coupon} setCoupon={setCoupon} preview={currentPreview} ready={ready} onPay={() => setPaying(true)} onHold={hold} />
      </div>
    </>}
    {sale && !report && <ReceiptPanel sale={sale} onNew={() => { setSale(null); search.current?.focus(); }} />}
    {paying && <PaymentSheet total={total} billReference={saleKey} onClose={() => { if (!busy) setPaying(false); }} onConfirm={pay} busy={busy} error={message} />}
    {toolsOpen && shift && <CounterTools shiftId={shift.id} onClose={() => setToolsOpen(false)} onSaved={message => { setToolsOpen(false); setMessage(message); }} />}
    {help && <div className="fixed inset-0 z-50 grid place-items-center bg-[#4A1230]/40 p-4"><section role="dialog" aria-modal="true" aria-label="Keyboard shortcuts" className="w-full max-w-sm rounded-2xl bg-[#FBF6EE] p-5">
      <h2 className="font-serif text-3xl">Keyboard shortcuts</h2><p className="mt-3">F2 · Search catalogue</p><p>F4 · Open payment</p><p>Ctrl + H · Hold bill</p><p>Esc · Close dialog</p>
      <button autoFocus className={secondary + " mt-4"} onClick={() => setHelp(false)}>Close</button></section></div>}
    {report && <div className="fixed inset-0 z-50 grid place-items-center bg-[#4A1230]/40 p-4"><section role="dialog" aria-modal="true" aria-label="Shift report" className="w-full max-w-md rounded-2xl bg-[#FBF6EE] p-5">
      <div className="pos-printable"><h2 className="font-serif text-3xl">Niaa · {report.shift.closedAt ? "Z-report" : "Shift report"}</h2>
        <p className="mt-3">Opening cash · {money(report.shift.openingCash)}</p>
        <p>Sales ({report.orderCount}) · {money(report.sales)}</p>
        <p>Discounts · {money(report.discounts)}</p>
        <p>Refunds · {money(report.refunds)}</p>
        <p>Net sales · {money(report.netSales)}</p>
        {Object.entries(report.totals).map(([method, amount]) => <p key={method}>{method} · {money(amount)}</p>)}
        <p>Tailoring collections · {money(report.customTotal)}</p>
        <p>Drawer adjustments · {money(report.drawerNet)}</p>
        {!!report.customPayments.length && <details className="text-sm"><summary>Tailoring entries</summary>
          {report.customPayments.map(p => <p key={p.id}>{p.enquiry.name} · {p.enquiry.message} · {p.method} · {money(p.amount)}</p>)}</details>}
        {!!report.cashMovements.length && <details className="text-sm"><summary>Drawer entries</summary>
          {report.cashMovements.map(m => <p key={m.id}>{m.reason} · {money(m.amount)}</p>)}</details>}
        {(["taxable", "cgst", "sgst", "igst"] as const).map(k => <p key={k}>{k.toUpperCase()} (sales) · {paise(report.tax[k])}</p>)}
        <p className="mt-2 font-semibold">Expected cash · {money(report.expectedCash)}</p>
        {!!report.refunds && <p className="text-xs">Cash refunds recorded through the register are included in drawer adjustments. Reconcile older or mixed refunds separately.</p>}
        {report.shift.countedCash !== null && <><p>Counted cash · {money(report.shift.countedCash)}</p><p>Difference · {money(report.shift.countedCash - report.expectedCash)}</p></>}
      </div><div className="pos-no-print mt-4 flex gap-2"><button className={primary} onClick={() => window.print()}>Print report</button>
        <button autoFocus className={secondary} onClick={() => setReport(null)}>Close</button></div>
    </section></div>}
  </main>;
}
