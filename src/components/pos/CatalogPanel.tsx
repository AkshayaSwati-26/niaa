"use client";

import { useEffect, useMemo, useState, type RefObject } from "react";
import { searchRegister } from "@/app/pos/actions";
import { field, secondary, money, productImage, type Variant } from "./types";

export default function CatalogPanel({ onAdd, searchRef, disabled }: {
  onAdd: (variant: Variant) => void; searchRef: RefObject<HTMLInputElement>; disabled: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [variants, setVariants] = useState<Variant[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  useEffect(() => {
    let current = true;
    const timer = setTimeout(() => {
      setStatus("Loading catalogue…");
      void searchRegister(query || category).then(rows => { if (current) { setVariants(rows); setStatus(""); } })
        .catch(() => { if (current) setStatus("Catalogue unavailable. Try again when connected."); });
    }, 180);
    return () => { current = false; clearTimeout(timer); };
  }, [query, category]);
  const groups = useMemo(() => {
    const result = new Map<string, Variant[]>();
    for (const v of variants) {
      if (category && v.product.category !== category) continue;
      const group = result.get(v.product.id) || [];
      group.push(v); result.set(v.product.id, group);
    }
    return Array.from(result.values());
  }, [variants, category]);
  const selectedGroup = groups.find(group => group[0].product.id === selected);
  useEffect(() => {
    if (!selected) return;
    const close = (e: KeyboardEvent) => { if (e.key === "Escape") setSelected(null); };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [selected]);
  function accept(v: Variant) {
    onAdd(v); setSelected(null); setQuery(""); searchRef.current?.focus();
  }
  return <section className="min-w-0 rounded-2xl border border-[#4A1230]/10 bg-white p-4 shadow-sm md:p-5">
    <h2 className="font-serif text-3xl">Catalogue</h2>
    <input ref={searchRef} className={field + " mt-4 w-full"} value={query} onChange={e => { setQuery(e.target.value); setCategory(""); setSelected(null); }}
      placeholder="Search name, SKU or scan barcode · F2" aria-label="Search catalogue"
      onKeyDown={async e => {
        if (e.key !== "Enter") return;
        e.preventDefault();
        try {
          const rows = await searchRegister(query);
          setVariants(rows);
          const exact = rows.find(v => v.barcode === query.trim() || v.sku.toLowerCase() === query.trim().toLowerCase());
          if (exact && (exact.stock > 0 || exact.product.madeToOrder)) accept(exact);
          else if (new Set(rows.map(v => v.product.id)).size === 1) setSelected(rows[0].product.id);
        } catch { setStatus("Catalogue unavailable. Try again when connected."); }
      }} />
    <div className="my-4 flex flex-wrap gap-2" aria-label="Categories">
      {["", "blouses", "sarees", "kurtis"].map(c => <button key={c} type="button" aria-pressed={category === c}
        className={secondary + (category === c ? " !border-[#A3345F] !bg-[#F4D3D6]" : "")}
        onClick={() => { setCategory(c); setQuery(""); setSelected(null); }}>{c || "All"}</button>)}
    </div>
    {status && <p role="status" className="text-sm">{status}</p>}
    {!status && !groups.length && <p className="text-sm">No matching items.</p>}
    <div className="grid max-h-[65vh] grid-cols-2 gap-3 overflow-y-auto p-1 sm:grid-cols-3 xl:grid-cols-4">
      {groups.map(group => {
        const v = group[0], image = productImage(v.product.images);
        const available = group.some(x => x.stock > 0 || x.product.madeToOrder);
        return <button key={v.product.id} type="button" disabled={disabled || !available} onClick={() => setSelected(v.product.id)}
          className="overflow-hidden rounded-xl border border-[#4A1230]/15 text-left hover:border-[#A3345F] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#A3345F] disabled:opacity-50">
          <div className="grid aspect-[4/3] place-items-center bg-[#F4D3D6]">
            {image ? <img src={image} alt="" loading="lazy" className="h-full w-full object-cover" /> : <span className="font-serif text-xl">Niaa</span>}
          </div>
          <div className="p-3"><b className="block leading-tight">{v.product.title}</b>
            <span className="mt-1 block text-sm">{money(v.product.price)}</span>
            <span className="mt-1 block text-xs text-[#0E5A4A]">{available ? "Select variant" : "Out of stock"}</span></div>
        </button>;
      })}
    </div>
    {selectedGroup && <div className="fixed inset-0 z-50 grid place-items-center bg-[#4A1230]/40 p-4" onClick={() => setSelected(null)}>
      <section role="dialog" aria-modal="true" aria-label="Select variant" onClick={e => e.stopPropagation()} className="w-full max-w-md rounded-2xl bg-[#FBF6EE] p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3"><h3 className="font-serif text-2xl">{selectedGroup[0].product.title}</h3>
          <button className={secondary} onClick={() => setSelected(null)} autoFocus>Close</button></div>
        <p className="mt-2 text-sm">Choose a size and available SKU.</p>
        <div className="mt-4 grid gap-2">{selectedGroup.map(v => <button key={v.id} disabled={disabled || (!v.stock && !v.product.madeToOrder)}
          onClick={() => accept(v)} className={secondary + " flex items-center justify-between text-left"}>
          <span>{v.size} · {v.sku}</span><span className="text-sm">{v.product.madeToOrder ? "Made to order" : v.stock + " in stock"}</span>
        </button>)}</div>
      </section>
    </div>}
  </section>;
}
