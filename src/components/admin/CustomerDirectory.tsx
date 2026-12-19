"use client";
import { useState, useTransition } from "react";
import { saveMeasurements } from "@/app/admin/customers/actions";

type Measurements = { blouse: string; kurti: string; notes: string };
type Customer = { id: string; name: string; email: string; phone: string; measurements: Measurements; orderCount: number; orderValue: number };
export default function CustomerDirectory({ initial, editable }: { initial: Customer[]; editable: boolean }) {
  const [rows, setRows] = useState(initial), [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Customer | null>(null), [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
  const filtered = rows.filter(u => `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(query.toLowerCase()));
  return <div className="grid gap-5 text-[#4A1230]"><h1 className="font-serif text-4xl">Customer profiles</h1>
    <input className={field} placeholder="Search name, email or phone" value={query} onChange={e => setQuery(e.target.value)} />
    {message && <p role="status">{message}</p>}
    {selected && <section className="grid gap-3 rounded-xl bg-white p-5"><h2 className="font-serif text-2xl">{selected.name}</h2>
      {(["blouse","kurti","notes"] as const).map(key => <label key={key} className="grid gap-1 capitalize">{key}<textarea className={field} readOnly={!editable} value={selected.measurements[key]} onChange={e => setSelected({ ...selected, measurements: { ...selected.measurements, [key]: e.target.value } })} /></label>)}
      <div className="flex gap-3">{editable && <button disabled={pending} className="rounded-lg bg-[#4A1230] px-4 py-2 text-white" onClick={() => start(async () => { try { const measurements = await saveMeasurements(selected.id, selected.measurements); setRows(old => old.map(u => u.id === selected.id ? { ...u, measurements } : u)); setMessage("Measurements saved."); } catch { setMessage("Could not save measurements."); } })}>Save profile</button>}
      <button onClick={() => setSelected(null)}>Close</button></div>
    </section>}
    <div className="grid gap-2">{filtered.map(u => <button key={u.id} className="rounded-xl bg-white p-4 text-left" onClick={() => setSelected(u)}><b>{u.name}</b><span className="block text-sm">{u.email} · {u.phone}</span><span className="text-sm">{u.orderCount} orders · ₹{u.orderValue.toLocaleString("en-IN")}</span></button>)}</div>
    {!filtered.length && <p>No matching registered customers.</p>}
  </div>;
}
