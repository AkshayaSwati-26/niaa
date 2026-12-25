"use client";

import { useEffect, useState } from "react";
import { findRegisterCustomers } from "@/app/pos/actions";
import { field, money, secondary } from "./types";
import type { BillDetails } from "./BillPanel";

type Customer = Awaited<ReturnType<typeof findRegisterCustomers>>[number];
export default function CustomerPicker({ details, onChange }: { details: BillDetails; onChange: (d: BillDetails) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    if (query.trim().length < 2) { setResults([]); return; }
    const timer = setTimeout(() => {
      void findRegisterCustomers(query).then(rows => { if (current) { setResults(rows); setError(""); } })
        .catch(() => { if (current) setError("Customer search is unavailable."); });
    }, 250);
    return () => { current = false; clearTimeout(timer); };
  }, [query]);
  return <div className="mt-4">
    <button className={secondary + " w-full text-left"} onClick={() => setOpen(v => !v)} aria-expanded={open}>
      {details.customer || "Walk-in customer"} · {open ? "Close" : "Find customer"}
    </button>
    {open && <div className="mt-2 grid gap-2 rounded-xl bg-[#FBF6EE] p-3">
      <input className={field} placeholder="Search name or phone" value={query} onChange={e => setQuery(e.target.value)} />
      {error && <p role="status">{error}</p>}
      {results.map(c => <button key={c.id} className={secondary + " text-left"} onClick={() => {
        setSelected(c); onChange({ ...details, customerId: c.id, customer: c.name, phone: c.phone }); setOpen(false);
      }}>{c.name} · {c.phone}</button>)}
      <p className="text-xs">For a new walk-in, enter a name and phone below.</p>
    </div>}
    {selected && selected.name === details.customer && <details className="mt-2 text-sm">
      <summary className="cursor-pointer">Recent purchases</summary>
      {selected.purchases.length ? selected.purchases.map(p => <p key={p.number}>{p.number} · {money(p.total)}</p>) : <p>No purchases found.</p>}
    </details>}
    <div className="mt-2 grid gap-2 sm:grid-cols-2">
      <input className={field} placeholder="Walk-in / customer name" aria-label="Customer name" value={details.customer}
        onChange={e => { setSelected(null); onChange({ ...details, customerId: undefined, customer: e.target.value }); }} />
      <input className={field} placeholder="Phone" aria-label="Customer phone" value={details.phone}
        onChange={e => { setSelected(null); onChange({ ...details, customerId: undefined, phone: e.target.value }); }} />
    </div>
  </div>;
}
