"use client";

import { useEffect, useState } from "react";
import DataTableView from "./DataTableView";

type Product = { id: string; slug: string; title: string; price: number; category: string; categoryId?: string; lifecycle: string; seoTitle?: string; seoDescription?: string; images: string; imageAlts?: string[]; collections?: { collectionId: string }[]; variants: { sku: string; size: string; stock: number; barcode?: string; cost: number; gstRate?: string; hsn?: string }[] };
type Taxon = { id: string; name: string; slug: string };
type LedgerRow = { id: string; date: string; product: string; sku: string; delta: number; balance: number; reason: string; reference?: string };
const columns = [
  { key: "date", label: "Date", render: (r: LedgerRow) => new Date(r.date).toLocaleString() },
  ...["product", "sku", "delta", "balance", "reason", "reference"].map(key => ({ key, label: key[0].toUpperCase() + key.slice(1) })),
];
const field = "rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2 text-sm";
async function send(url: string, method: string, body: unknown) {
  const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const result = await response.json();
  if (!response.ok) throw new Error(typeof result.error === "string" ? result.error : "Could not save changes.");
  return result;
}
function parseCsv(text: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = "", quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (ch === '"') { if (quoted && text[i + 1] === '"') { cell += '"'; i++; } else quoted = !quoted; }
    else if (!quoted && ch === ",") { row.push(cell); cell = ""; }
    else if (!quoted && (ch === "\n" || ch === "\r")) { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); if (row.some(Boolean)) rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (quoted) throw new Error("CSV contains an unclosed quote.");
  row.push(cell); if (row.some(Boolean)) rows.push(row); return rows;
}
export default function CatalogWorkspace({ products, reload }: { products: Product[]; reload: () => void }) {
  const [taxonomy, setTaxonomy] = useState<{ categories: Taxon[]; collections: Taxon[] }>({ categories: [], collections: [] });
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [preview, setPreview] = useState<Record<string, string>[]>([]);
  const [valuation, setValuation] = useState<number>();
  const refreshTaxonomy = () => { void fetch("/api/admin/products/taxonomy").then(r => r.json()).then(setTaxonomy); };
  useEffect(() => { refreshTaxonomy(); void fetch("/api/admin/products/ledger?pageSize=1").then(r => r.json()).then(r => setValuation(r.valuation)); }, []);
  const run = async (action: () => Promise<void>) => { try { await action(); } catch (error) { setMessage(error instanceof Error ? error.message : "Could not complete action."); } };
  function exportCsv() {
    const rows = [["slug", "title", "category", "price", "size", "sku", "stock", "cost", "barcode", "hsn", "gstRate"], ...products.flatMap(p => p.variants.map(v => [p.slug, p.title, p.category, p.price ?? "", v.size, v.sku, v.stock, v.cost, v.barcode, v.hsn, v.gstRate]))];
    const csv = rows.map(row => row.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); const a = document.createElement("a"); a.href = url; a.download = "catalog.csv"; a.click(); URL.revokeObjectURL(url);
  }
  async function readCsv(file: File) {
    const [head, ...rows] = parseCsv(await file.text());
    const required = ["slug", "title", "category", "price", "size", "sku", "stock"];
    if (!head || required.some(k => !head.includes(k))) throw new Error("CSV is missing required columns. Export the catalog for a template.");
    const entries = rows.map(row => Object.fromEntries(head.map((key, i) => [key.trim(), (row[i] || "").trim()])));
    if (entries.some(r => !/^[a-z0-9-]+$/.test(r.slug) || !r.title || !r.category || !r.size || !r.sku || !/^\d+$/.test(r.stock) || !/^\d+$/.test(r.price) || +r.price < 1)) throw new Error("Some rows have invalid values. Check slugs, prices, sizes and stock.");
    if (new Set(entries.map(r => r.sku)).size !== entries.length) throw new Error("CSV contains duplicate SKUs.");
    setPreview(entries); setMessage(`${entries.length} variant rows ready to import.`);
  }
  async function importCsv() {
    const bySlug = new Map<string, Record<string, string>[]>();
    for (const row of preview) bySlug.set(row.slug, [...(bySlug.get(row.slug) || []), row]);
    let count = 0;
    for (const [slug, rows] of bySlug) {
      const first = rows[0];
      const variants = rows.map(r => ({ size: r.size, sku: r.sku, stock: +r.stock, ...(r.cost ? { cost: +r.cost } : {}), barcode: r.barcode || null, hsn: r.hsn || null, gstRate: r.gstRate ? +r.gstRate : null }));
      const existing = products.find(p => p.slug === slug);
      await send(existing ? `/api/admin/products/${existing.id}` : "/api/admin/products", existing ? "PATCH" : "POST", { slug, title: first.title, category: first.category, price: +first.price, description: first.title, variants, adjustmentReason: "CSV_IMPORT" });
      count++;
    }
    setPreview([]); setMessage(`Imported ${count} products.`); reload();
  }
  return <section className="mb-8 grid gap-4 rounded-2xl border border-[#4A1230]/15 bg-white/70 p-5 text-[#4A1230]">
    <h2 className="font-serif text-3xl">Catalog and inventory</h2>
    <p className="text-sm">Stock valuation {valuation === undefined ? "—" : `₹${valuation.toLocaleString("en-IN")}`}</p>
    <details><summary className="cursor-pointer font-medium">Categories and collections</summary>
      <form className="mt-3 flex flex-wrap gap-2" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); void run(async () => { await send("/api/admin/products/taxonomy", "POST", Object.fromEntries(f)); refreshTaxonomy(); setMessage("Saved taxonomy."); }); }}>
        <select name="kind" className={field}><option value="category">Category</option><option value="collection">Collection</option></select>
        <input name="name" required placeholder="Name" className={field} /><input name="slug" required placeholder="slug" className={field} /><button className={field}>Save</button>
      </form><p className="mt-2 text-sm">Categories: {taxonomy.categories.map(x => x.name).join(", ") || "None"}</p><p className="text-sm">Collections: {taxonomy.collections.map(x => x.name).join(", ") || "None"}</p>
    </details>
    <details><summary className="cursor-pointer font-medium">CSV import and export</summary><div className="mt-3 flex flex-wrap gap-3">
      <button className={field} onClick={exportCsv}>Export catalog</button><input type="file" accept=".csv,text/csv" onChange={e => { const f = e.target.files?.[0]; if (f) void run(() => readCsv(f)); }} />
      {preview.length > 0 && <button className={field} onClick={() => void run(importCsv)}>Import {preview.length} rows</button>}
    </div></details>
    <details><summary className="cursor-pointer font-medium">Bulk edit and product details</summary><div className="mt-3 grid gap-3">
      <div className="flex flex-wrap gap-2">{["DRAFT", "ACTIVE", "ARCHIVED"].map(state => <button key={state} disabled={!selected.length} className={field + " disabled:opacity-40"} onClick={() => void run(async () => { for (const id of selected) await send(`/api/admin/products/${id}`, "PATCH", { lifecycle: state }); setSelected([]); reload(); setMessage("Bulk edit saved."); })}>{state} selected</button>)}</div>
      {products.map(p => <details key={p.id} className="rounded-lg border border-[#4A1230]/15 p-3"><summary className="cursor-pointer"><input type="checkbox" aria-label={`Select ${p.title}`} checked={selected.includes(p.id)} onChange={e => setSelected(e.target.checked ? [...selected, p.id] : selected.filter(id => id !== p.id))} /> {p.title}</summary>
        <ProductEditor product={p} taxonomy={taxonomy} save={body => run(async () => { await send(`/api/admin/products/${p.id}`, "PATCH", body); reload(); setMessage("Product saved."); })} duplicate={() => void run(async () => { const slug = `${p.slug}-copy-${Date.now().toString(36)}`; await send("/api/admin/products", "POST", { slug, title: `${p.title} copy`, description: p.title, category: p.category, price: (p as Product & { price: number }).price, lifecycle: "DRAFT", variants: p.variants.map(v => ({ size: v.size, sku: `${slug}-${v.size}`, stock: 0 })) }); reload(); setMessage("Draft copy created."); })} />
      </details>)}
    </div></details>
    <details><summary className="cursor-pointer font-medium">Stock ledger</summary><div className="mt-3"><DataTableView<LedgerRow> endpoint="/api/admin/products/ledger" columns={columns} /></div></details>
    {message && <p role="status" className="text-sm">{message}</p>}
  </section>;
}

function ProductEditor({ product: p, taxonomy, save, duplicate }: {
  product: Product; taxonomy: { categories: Taxon[]; collections: Taxon[] };
  save: (body: unknown) => Promise<void>; duplicate: () => void;
}) {
  const [images, setImages] = useState<{ url: string; alt: string }[]>(() => {
    try { return (JSON.parse(p.images || "[]") as string[]).map((url, i) => ({ url, alt: p.imageAlts?.[i] || "" })); } catch { return []; }
  });
  function reorder(index: number, offset: number) {
    const next = [...images], target = index + offset;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]]; setImages(next);
  }
  return <form className="mt-4 grid gap-4" onSubmit={e => {
    e.preventDefault(); const f = new FormData(e.currentTarget);
    const category = taxonomy.categories.find(c => c.id === f.get("categoryId"));
    const variants = p.variants.map((v, i) => ({ size: v.size, sku: v.sku, ...(Number(f.get(`stock-${i}`)) !== v.stock ? { stock: Number(f.get(`stock-${i}`)) } : {}), cost: Number(f.get(`cost-${i}`)), barcode: String(f.get(`barcode-${i}`) || "") || null, hsn: String(f.get(`hsn-${i}`) || "") || null, gstRate: f.get(`gst-${i}`) === "" ? null : Number(f.get(`gst-${i}`)) }));
    void save({ title: f.get("title"), lifecycle: f.get("lifecycle"), seoTitle: f.get("seoTitle") || null, seoDescription: f.get("seoDescription") || null, ...(category ? { categoryId: category.id, category: category.slug } : {}), collectionIds: f.getAll("collections"), images: images.map(x => x.url), imageAlts: images.map(x => x.alt), variants, adjustmentReason: f.get("reason") });
  }}>
    <div className="grid gap-3 sm:grid-cols-2">
      <label className="grid gap-1 text-sm">Title<input name="title" defaultValue={p.title} required className={field} /></label>
      <label className="grid gap-1 text-sm">Status<select name="lifecycle" defaultValue={p.lifecycle} className={field}>{["DRAFT", "ACTIVE", "ARCHIVED"].map(s => <option key={s}>{s}</option>)}</select></label>
      <label className="grid gap-1 text-sm">Category<select name="categoryId" defaultValue={p.categoryId || ""} className={field}><option value="">Keep {p.category}</option>{taxonomy.categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
      <label className="grid gap-1 text-sm">SEO title<input name="seoTitle" defaultValue={p.seoTitle || ""} className={field} /></label>
      <label className="grid gap-1 text-sm sm:col-span-2">SEO description<input name="seoDescription" defaultValue={p.seoDescription || ""} className={field} /></label>
    </div>
    <fieldset className="flex flex-wrap gap-3"><legend className="text-sm font-medium">Collections</legend>{taxonomy.collections.map(c => <label key={c.id} className="text-sm"><input type="checkbox" name="collections" value={c.id} defaultChecked={p.collections?.some(x => x.collectionId === c.id)} /> {c.name}</label>)}</fieldset>
    <fieldset className="grid gap-2"><legend className="text-sm font-medium">Variants and stock take</legend>
      {p.variants.map((v, i) => <div key={v.sku} className="flex flex-wrap items-end gap-2"><span className="text-sm">{v.size} · {v.sku}</span>
        {([["stock", "Stock", v.stock], ["cost", "Cost ₹", v.cost], ["barcode", "Barcode", v.barcode], ["hsn", "HSN", v.hsn], ["gst", "GST %", v.gstRate]] as const).map(([key, label, value]) => <label key={key} className="grid gap-1 text-xs">{label}<input name={`${key}-${i}`} type={["stock", "cost", "gst"].includes(key) ? "number" : "text"} min="0" step={key === "gst" ? "0.01" : "1"} defaultValue={value ?? ""} className={field + " w-28"} /></label>)}
      </div>)}
      <label className="grid gap-1 text-sm">Reason for stock changes<input name="reason" placeholder="Stock take, correction, delivery…" className={field} /></label>
    </fieldset>
    <fieldset className="grid gap-2"><legend className="text-sm font-medium">Images and alternative text</legend>
      {images.map((image, i) => <div key={i} className="flex flex-wrap items-center gap-2"><input aria-label="Image URL" value={image.url} className={field} onChange={e => setImages(images.map((x, n) => n === i ? { ...x, url: e.target.value } : x))} /><input aria-label="Alternative text" placeholder="Alternative text" value={image.alt} className={field} onChange={e => setImages(images.map((x, n) => n === i ? { ...x, alt: e.target.value } : x))} /><button type="button" disabled={!i} onClick={() => reorder(i, -1)}>↑</button><button type="button" disabled={i === images.length - 1} onClick={() => reorder(i, 1)}>↓</button><button type="button" onClick={() => setImages(images.filter((_, n) => n !== i))}>Remove</button></div>)}
      <button type="button" className={field} onClick={() => setImages([...images, { url: "", alt: "" }])}>Add image URL</button>
    </fieldset>
    <div className="flex gap-3"><button className="rounded-lg bg-[#4A1230] px-4 py-2 text-white">Save product</button><button type="button" className={field} onClick={duplicate}>Duplicate as draft</button></div>
  </form>;
}
