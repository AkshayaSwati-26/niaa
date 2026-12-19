"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import Frame from "@/components/Frame";
import Card from "@/components/Card";

const categories = [["", "All pieces"], ["blouses", "Blouses"], ["sarees", "Sarees"], ["kurtis", "Kurtis"], ["custom", "Custom"], ["accessories", "Accessories"]];
const PAGE_SIZE = 12;
const EMPTY_FILTERS = { minPrice: "", maxPrice: "", fabric: "", work: "", occasion: "", availability: "" };
const sampleProducts = [
  { id: "sample-aari", slug: "peacock-aari-preview", title: "Peacock Aari Bridal Blouse", category: "blouses", price: 8500, description: "An heirloom blouse finished by hand in Chennai.", tone: "from-orchid via-[#7a2a52] to-plum", fabric: "Raw silk", work: "Aari", occasion: "Bridal", madeToOrder: true, variants: [] },
  { id: "sample-saree", slug: "zari-kanchi-preview", title: "Zari Kanchi Saree", category: "sarees", price: 14900, description: "A graceful silk weave with a fine zari border.", tone: "from-gold via-[#a57d31] to-emerald", fabric: "Silk", work: "Zari", occasion: "Festive", madeToOrder: false, variants: [] },
  { id: "sample-kurti", slug: "embroidered-kurti-preview", title: "Hand-embroidered Kurti", category: "kurtis", price: 3200, description: "Easy elegance with delicate hand embroidery.", tone: "from-[#e58aa8] via-orchid to-plum", fabric: "Cotton", work: "Embroidery", occasion: "Everyday", madeToOrder: false, variants: [] },
  { id: "sample-custom", slug: "custom-festive-preview", title: "Custom Festive Blouse", category: "custom", price: 9800, description: "A made-to-order piece designed around your saree.", tone: "from-emerald via-[#347c69] to-plum", fabric: "Silk", work: "Aari", occasion: "Festive", madeToOrder: true, variants: [] },
];

type Filters = typeof EMPTY_FILTERS;
function readUrl() {
  const params = new URLSearchParams(window.location.search);
  return {
    category: params.get("category") || "",
    q: params.get("q") || "",
    sort: params.get("sort") || "newest",
    filters: { minPrice: params.get("minPrice") || "", maxPrice: params.get("maxPrice") || "", fabric: params.get("fabric") || "", work: params.get("work") || "", occasion: params.get("occasion") || "", availability: params.get("availability") || "" },
  };
}

function SampleCard({ product, index }: { product: typeof sampleProducts[number]; index: number }) {
  return <motion.article initial={{ opacity: 0, y: 24 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: .65, delay: index * .05 }} className="min-w-0">
    <div aria-hidden="true" className={`relative aspect-[4/5] overflow-hidden rounded-soft bg-gradient-to-br ${product.tone} shadow-[0_18px_55px_-38px_rgba(59,19,48,.32)]`}><div className="absolute inset-4 rounded-[16px] border border-white/35"/><div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-plum/45 to-transparent"/><span className="absolute bottom-3 left-3 rounded-full bg-pearl/90 px-3 py-1.5 text-[9px] uppercase tracking-[.12em] text-plum">Preview piece</span></div>
    <p className="mt-3 text-[9px] uppercase tracking-[.18em] text-orchid">{product.category}</p><h2 className="mt-1 font-serif text-xl leading-tight sm:text-2xl">{product.title}</h2><p className="mt-2 text-sm font-medium">{product.price ? `Rs. ${product.price.toLocaleString("en-IN")}` : "Custom pricing"}</p>
  </motion.article>;
}

function ProductSkeleton() {
  return <div aria-hidden="true" className="animate-pulse"><div className="aspect-[4/5] rounded-soft bg-gradient-to-br from-peach via-mist to-peach"/><div className="mt-4 h-4 w-1/3 rounded-full bg-plum/10"/><div className="mt-2 h-6 w-3/4 rounded-full bg-plum/10"/><div className="mt-2 h-4 w-1/4 rounded-full bg-plum/10"/></div>;
}

export default function Shop() {
  const [cat, setCat] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [filters, setFilters] = useState<Filters>(EMPTY_FILTERS);
  const [products, setProducts] = useState<any[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const [filterOpen, setFilterOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [retry, setRetry] = useState(0);

  const writeUrl = useCallback((next: { category?: string; q?: string; sort?: string; filters?: Filters }) => {
    const params = new URLSearchParams(window.location.search);
    const values: Record<string, string> = { category: next.category ?? cat, q: next.q ?? query, sort: next.sort ?? sort, ...(next.filters ?? filters) };
    for (const [key, value] of Object.entries(values)) {
      if (value && !(key === "sort" && value === "newest")) params.set(key, value);
      else params.delete(key);
    }
    const url = `${window.location.pathname}${params.size ? `?${params.toString()}` : ""}`;
    window.history.pushState({}, "", url);
  }, [cat, query, sort, filters]);

  useEffect(() => {
    const initial = readUrl();
    setCat(initial.category); setSearchInput(initial.q); setQuery(initial.q); setSort(initial.sort); setFilters(initial.filters); setReady(true);
    const onPopState = () => { const next = readUrl(); setCat(next.category); setSearchInput(next.q); setQuery(next.q); setSort(next.sort); setFilters(next.filters); };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, []);

  useEffect(() => { const timer = window.setTimeout(() => setQuery(searchInput.trim()), 320); return () => window.clearTimeout(timer); }, [searchInput]);
  useEffect(() => { if (ready && query !== new URLSearchParams(window.location.search).get("q")?.trim()) writeUrl({ q: query }); }, [query, ready, writeUrl]);

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/wishlist", { signal: controller.signal }).then((response) => response.ok ? response.json() : []).then((items) => setWishlist(Array.isArray(items) ? items.map((item: any) => item.productId) : [])).catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true); setLoadingMore(false); setLoadError(false);
      const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: "0" });
      if (cat) params.set("category", cat); if (query) params.set("q", query); if (sort !== "newest") params.set("sort", sort);
      Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
      try {
        const response = await fetch(`/api/products?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Product request failed (${response.status})`);
        const data = await response.json();
        const items = Array.isArray(data) ? data : data.items;
        if (!Array.isArray(items)) throw new Error("Unexpected product response");
        setProducts(items); setTotal(Array.isArray(data) ? items.length : Number(data.total) || 0);
      } catch {
        if (controller.signal.aborted) return;
        setProducts([]); setTotal(0); setLoadError(true);
      } finally { if (!controller.signal.aborted) setLoading(false); }
    }, 150);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [cat, query, sort, filters, retry, ready]);

  const samples = useMemo(() => sampleProducts.filter((p) => (!cat || p.category === cat) && (!query || p.title.toLowerCase().includes(query.toLowerCase())) && (!filters.minPrice || p.price >= Number(filters.minPrice)) && (!filters.maxPrice || p.price <= Number(filters.maxPrice)) && (!filters.fabric || p.fabric.toLowerCase().includes(filters.fabric.toLowerCase())) && (!filters.work || p.work.toLowerCase().includes(filters.work.toLowerCase())) && (!filters.occasion || p.occasion.toLowerCase().includes(filters.occasion.toLowerCase())) && (!filters.availability || (filters.availability === "made-to-order" ? p.madeToOrder : !p.madeToOrder))).sort((a, b) => sort === "price_asc" ? a.price - b.price : sort === "price_desc" ? b.price - a.price : 0), [cat, query, sort, filters]);
  const activeFilters = useMemo(() => Object.entries(filters).filter(([, value]) => value), [filters]);
  const toggleWishlist = async (id: string) => {
    const removing = wishlist.includes(id);
    setWishlist((items) => removing ? items.filter((item) => item !== id) : [...items, id]);
    try { await fetch("/api/wishlist", { method: removing ? "DELETE" : "POST", body: JSON.stringify({ productId: id }) }); } catch {}
  };
  const setCategory = (value: string) => { setCat(value); writeUrl({ category: value }); };
  const setSortValue = (value: string) => { setSort(value); writeUrl({ sort: value }); };
  const updateFilters = (next: Filters) => { setFilters(next); writeUrl({ filters: next }); };
  const clearFilters = () => { setCat(""); setSearchInput(""); setQuery(""); setSort("newest"); setFilters(EMPTY_FILTERS); window.history.pushState({}, "", window.location.pathname); };
  const loadMore = async () => {
    if (loadingMore || products.length >= total) return;
    setLoadingMore(true);
    const params = new URLSearchParams({ limit: String(PAGE_SIZE), offset: String(products.length) });
    if (cat) params.set("category", cat); if (query) params.set("q", query); if (sort !== "newest") params.set("sort", sort);
    Object.entries(filters).forEach(([key, value]) => { if (value) params.set(key, value); });
    try { const response = await fetch(`/api/products?${params}`); if (!response.ok) throw new Error(); const data = await response.json(); setProducts((items) => [...items, ...(Array.isArray(data) ? data : data.items)]); setTotal(Array.isArray(data) ? products.length + data.length : Number(data.total) || 0); }
    catch { setLoadError(true); }
    finally { setLoadingMore(false); }
  };

  const visibleProducts = loadError ? samples : products;
  const title = cat ? `${categories.find(([slug]) => slug === cat)?.[1] || "The Shop"}` : "The shop";
  const description = cat === "sarees" ? "Silks and weaves for celebrations, rituals, and every day." : cat === "kurtis" ? "Comfortable, considered pieces, finished with a handcrafted touch." : cat === "blouses" ? "Aari and designer blouses shaped around your occasion." : cat === "custom" ? "Made-to-order pieces created in conversation with you." : "Handcrafted Aari blouses, sarees and kurtis, made with care in Chennai.";

  return <Frame><main className="px-5 py-10 sm:px-8 md:px-16 md:py-14">
    <div className="mx-auto max-w-[1760px]">
      <header className="mb-8 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end"><div><p className="text-[10px] font-medium uppercase tracking-[.24em] text-orchid">Niaa Boutique · Chennai</p><h1 className="mt-2 font-serif text-5xl font-light leading-none sm:text-6xl md:text-7xl">{title}</h1></div><p className="max-w-xl text-sm leading-relaxed text-plum/70 sm:text-right">{description}</p></header>
      <div className="sticky top-0 z-30 -mx-5 border-y border-plum/10 bg-pearl/90 px-5 backdrop-blur-lg sm:-mx-8 sm:px-8 md:-mx-16 md:px-16">
        <div className="flex min-h-16 flex-wrap items-center gap-x-5 gap-y-2 py-2 md:gap-x-8">
          <div role="tablist" aria-label="Shop category" className="flex flex-wrap items-center gap-x-5 md:gap-x-7">{categories.map(([value, label]) => <button role="tab" aria-selected={cat === value} key={value} type="button" onClick={() => setCategory(value)} className={`relative whitespace-nowrap py-2 text-[10px] uppercase tracking-[.13em] transition-colors hover:text-orchid focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid ${cat === value ? "text-orchid" : "text-plum/75"}`}>{label}{cat === value && <motion.span layoutId="shop-category-underline" className="absolute inset-x-0 bottom-0 h-px bg-orchid" transition={{ type: "spring", stiffness: 380, damping: 32 }}/>}</button>)}</div>
          <button type="button" aria-expanded={filterOpen} aria-controls="shop-filter-panel" onClick={() => setFilterOpen((open) => !open)} className="rounded-full border border-plum/20 px-4 py-2 text-[10px] uppercase tracking-[.12em] hover:border-orchid focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">Filter{activeFilters.length > 0 && ` · ${activeFilters.length}`}</button>
          <label className="ml-auto flex min-w-[9rem] items-center border-b border-plum/25 normal-case tracking-normal sm:w-48"><span className="sr-only">Search products</span><input value={searchInput} onChange={(event) => setSearchInput(event.target.value)} placeholder="Search pieces" className="w-full bg-transparent py-2 text-sm outline-none placeholder:text-plum/50"/></label>
          <label className="sr-only" htmlFor="shop-sort">Sort products</label><select id="shop-sort" value={sort} onChange={(event) => setSortValue(event.target.value)} className="max-w-[8.5rem] bg-transparent py-2 text-[10px] uppercase tracking-[.12em] focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid"><option value="newest">Newest</option><option value="best-selling">Best sellers</option><option value="price_asc">Price: low to high</option><option value="price_desc">Price: high to low</option></select>
          <span role="status" aria-live="polite" className="w-full text-[10px] text-plum/55 md:w-auto">{loading ? "Updating pieces…" : `Showing ${visibleProducts.length} of ${loadError ? samples.length : total}`}</span>
        </div>
        <AnimatePresence initial={false}>{filterOpen && <motion.div id="shop-filter-panel" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden"><div className="grid gap-x-5 gap-y-4 border-t border-plum/10 py-4 sm:grid-cols-2 lg:grid-cols-5">
          <label className="text-[10px] uppercase tracking-[.12em]">Min price <input inputMode="numeric" type="number" min="0" value={filters.minPrice} onChange={(e) => updateFilters({ ...filters, minPrice: e.target.value })} placeholder="Rs. 1,800" className="mt-1.5 block w-full rounded-soft border border-plum/15 bg-white/50 px-3 py-2 text-sm normal-case tracking-normal outline-none focus:border-orchid"/></label>
          <label className="text-[10px] uppercase tracking-[.12em]">Max price <input inputMode="numeric" type="number" min="0" value={filters.maxPrice} onChange={(e) => updateFilters({ ...filters, maxPrice: e.target.value })} placeholder="Rs. 28,000" className="mt-1.5 block w-full rounded-soft border border-plum/15 bg-white/50 px-3 py-2 text-sm normal-case tracking-normal outline-none focus:border-orchid"/></label>
          <label className="text-[10px] uppercase tracking-[.12em]">Fabric <select value={filters.fabric} onChange={(e) => updateFilters({ ...filters, fabric: e.target.value })} className="mt-1.5 block w-full rounded-soft border border-plum/15 bg-pearl px-3 py-2 text-sm normal-case tracking-normal"><option value="">Any fabric</option>{["Silk", "Raw silk", "Kanjivaram silk", "Cotton", "Tissue", "Georgette"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="text-[10px] uppercase tracking-[.12em]">Handwork <select value={filters.work} onChange={(e) => updateFilters({ ...filters, work: e.target.value })} className="mt-1.5 block w-full rounded-soft border border-plum/15 bg-pearl px-3 py-2 text-sm normal-case tracking-normal"><option value="">Any work</option>{["Aari", "Zardosi", "Zari", "Mirror", "Embroidery", "Maggam", "Cutwork"].map((x) => <option key={x}>{x}</option>)}</select></label>
          <label className="text-[10px] uppercase tracking-[.12em]">Availability <select value={filters.availability} onChange={(e) => updateFilters({ ...filters, availability: e.target.value })} className="mt-1.5 block w-full rounded-soft border border-plum/15 bg-pearl px-3 py-2 text-sm normal-case tracking-normal"><option value="">Any availability</option><option value="ready-to-ship">Ready to ship</option><option value="made-to-order">Made to order</option></select></label>
          <label className="text-[10px] uppercase tracking-[.12em] sm:col-span-2 lg:col-span-2">Occasion <select value={filters.occasion} onChange={(e) => updateFilters({ ...filters, occasion: e.target.value })} className="mt-1.5 block w-full rounded-soft border border-plum/15 bg-pearl px-3 py-2 text-sm normal-case tracking-normal"><option value="">Any occasion</option>{["Bridal", "Festive", "Everyday", "Wedding guest", "Ceremony"].map((x) => <option key={x}>{x}</option>)}</select></label>
        </div></motion.div>}</AnimatePresence>
        {activeFilters.length > 0 && <div className="flex flex-wrap gap-2 border-t border-plum/10 py-3">{activeFilters.map(([key, value]) => <button key={key} type="button" onClick={() => updateFilters({ ...filters, [key]: "" })} className="rounded-full bg-peach/60 px-3 py-1.5 text-[10px] text-plum hover:bg-peach focus-visible:outline focus-visible:outline-2 focus-visible:outline-orchid">{key === "minPrice" ? `Min Rs. ${value}` : key === "maxPrice" ? `Max Rs. ${value}` : value} <span aria-hidden="true">×</span></button>)}</div>}
      </div>

      {loadError && <div role="status" className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-soft bg-peach/40 px-4 py-3 text-sm"><p>The live catalogue is unavailable. Browse these sample pieces while the catalogue reconnects.</p><button type="button" onClick={() => setRetry((value) => value + 1)} className="rounded-full border border-plum/30 px-4 py-2 text-xs uppercase tracking-[.12em] hover:bg-plum hover:text-pearl focus-visible:outline focus-visible:outline-2 focus-visible:outline-plum">Try again</button></div>}
      {loading ? <div aria-label="Loading products" className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4 lg:gap-x-8">{Array.from({ length: 8 }, (_, index) => <ProductSkeleton key={index}/>)}</div>
        : visibleProducts.length ? <motion.div layout className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-4 lg:gap-x-8">
          <AnimatePresence mode="popLayout">{visibleProducts.map((product, index) => <motion.div layout key={product.id || product.slug || product.title} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: .97 }} transition={{ duration: .4, delay: (index % 8) * .035 }} className="min-w-0">{loadError ? <SampleCard product={sampleProducts.find((sample) => sample.id === product.id) || sampleProducts[index % sampleProducts.length]} index={index}/> : <Card p={product} i={index} sharedImage wish={wishlist.includes(product.id)} onWish={() => toggleWishlist(product.id)}/>}</motion.div>).flatMap((card, index) => index > 0 && index % 8 === 0 ? [<motion.aside key={`editorial-${index}`} initial={{ opacity: 0 }} whileInView={{ opacity: 1 }} viewport={{ once: true }} className="col-span-full overflow-hidden rounded-softer bg-gradient-to-r from-peach via-[#f1e5e8] to-mist px-6 py-8 sm:px-10 md:flex md:items-center md:justify-between md:gap-8"><div><p className="text-[9px] uppercase tracking-[.22em] text-orchid">Made slowly in Chennai</p><p className="mt-2 max-w-xl font-serif text-2xl leading-tight sm:text-3xl">A little time, a lot of handwork. Pieces worth keeping close.</p></div><span aria-hidden="true" className="mt-5 hidden font-serif text-5xl italic text-orchid/50 md:block">Niaa</span></motion.aside>, card] : [card])}</AnimatePresence>
        </motion.div>
        : <div className="mt-12 rounded-softer bg-peach/30 p-8 text-center"><p className="font-serif text-2xl">No pieces match those filters yet.</p><button type="button" onClick={clearFilters} className="mt-4 rounded-full bg-plum px-5 py-3 text-xs uppercase tracking-[.14em] text-pearl hover:bg-orchid focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-orchid">Clear filters</button></div>}
      {!loading && !loadError && products.length < total && <div className="mt-14 text-center"><p className="mb-4 text-xs text-plum/60">Showing {products.length} of {total}</p><button type="button" onClick={loadMore} disabled={loadingMore} className="rounded-full border border-plum/35 px-8 py-4 text-[10px] font-medium uppercase tracking-[.18em] transition hover:bg-plum hover:text-pearl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-orchid disabled:opacity-50">{loadingMore ? "Loading pieces…" : "Load more"}</button></div>}
    </div>
  </main></Frame>;
}
