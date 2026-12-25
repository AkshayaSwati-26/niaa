"use client";
import { useState, useTransition } from "react";
import { listCustomOrders, saveCustomOrder, type CustomInput } from "@/app/admin/custom/actions";
import Link from "next/link";

const stages = ["ENQUIRY", "QUOTED", "ADVANCE_PAID", "IN_PRODUCTION", "TRIAL", "READY", "DELIVERED"] as const;
type Row = Awaited<ReturnType<typeof listCustomOrders>>[number];
const empty: CustomInput = { name: "", phone: "", details: { title: "", stage: "ENQUIRY", quote: 0, advance: 0, due: "", artisan: "", measurements: "", reference: "", customerNote: "" } };
const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
export default function CustomOrders({ initial }: { initial: Row[] }) {
  const [rows, setRows] = useState(initial);
  const [edit, setEdit] = useState<CustomInput | null>(null);
  const [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  function save() {
    if (!edit) return;
    start(async () => { try { await saveCustomOrder(edit); setRows(await listCustomOrders()); setEdit(null); setMessage("Custom order saved."); } catch (e) { setMessage(e instanceof Error ? e.message : "Could not save order."); } });
  }
  return <div className="grid gap-5 text-[#4A1230]">
    <header className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs uppercase tracking-widest text-[#865B28]">Atelier</p><h1 className="font-serif text-4xl">Custom orders</h1></div><div className="flex gap-3"><Link className="rounded-lg border border-[#4A1230]/20 px-4 py-2" href="/pos">Collect at register</Link><button className="rounded-lg bg-[#4A1230] px-4 py-2 text-white" onClick={() => setEdit(structuredClone(empty))}>New order</button></div></header>
    {message && <p role="status">{message}</p>}
    {edit && <form className="grid gap-3 rounded-2xl bg-white p-5" onSubmit={e => { e.preventDefault(); save(); }}>
      <h2 className="font-serif text-2xl">{edit.id ? "Edit order" : "New custom order"}</h2>
      <div className="grid gap-3 sm:grid-cols-2">{([['name','Customer name'],['phone','Phone']] as const).map(([key,label]) => <label key={key} className="grid gap-1">{label}<input required value={edit[key]} onChange={e => setEdit({ ...edit, [key]: e.target.value })} className={field} /></label>)}
      {([['title','Design'],['artisan','Artisan'],['due','Due date'],['reference','Reference photo URL'],['measurements','Measurements'],['customerNote','Customer note']] as const).map(([key,label]) => <label key={key} className="grid gap-1">{label}<input required={key === "title"} type={key === "due" ? "date" : "text"} value={edit.details[key]} onChange={e => setEdit({ ...edit, details: { ...edit.details, [key]: e.target.value } })} className={field} /></label>)}
      {([['quote','Quote ₹'],['advance','Collected ₹']] as const).map(([key,label]) => <label key={key} className="grid gap-1">{label}<input type="number" min="0" disabled={key === "advance" && !!rows.find(r => r.id === edit.id)?.hasCollections} value={edit.details[key]} onChange={e => setEdit({ ...edit, details: { ...edit.details, [key]: Number(e.target.value) } })} className={field} /></label>)}
      <label className="grid gap-1">Stage<select className={field} value={edit.details.stage} onChange={e => setEdit({ ...edit, details: { ...edit.details, stage: e.target.value as typeof edit.details.stage } })}>{stages.map(s => <option key={s}>{s}</option>)}</select></label></div>
      <div className="flex gap-3"><button disabled={pending} className="rounded-lg bg-[#4A1230] px-4 py-2 text-white">Save</button><button type="button" onClick={() => setEdit(null)}>Cancel</button></div>
    </form>}
    <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">{stages.map(stage => <section key={stage} className="rounded-xl border border-[#4A1230]/10 bg-white/70 p-4"><h2 className="text-xs font-semibold tracking-wider">{stage.replaceAll("_", " ")}</h2>
      {rows.filter(r => r.details.stage === stage).map(r => <button key={r.id} onClick={() => setEdit(r)} className="mt-3 block w-full rounded-lg border border-[#4A1230]/15 bg-white p-3 text-left"><b>{r.details.title}</b><span className="block text-sm">{r.name} · {r.phone}</span><span className="block text-sm">Balance ₹{(r.details.quote - r.details.advance).toLocaleString("en-IN")}</span>{r.details.due && <span className={r.details.due < new Date().toISOString().slice(0,10) && stage !== "DELIVERED" ? "text-red-700" : "text-sm"}>Due {r.details.due}</span>}</button>)}
    </section>)}</div>
  </div>;
}
