"use client";
import { useState, useTransition } from "react";
import type { Coupon } from "@/lib/coupons";
import { saveCoupons } from "@/app/admin/coupons/actions";
const field = "min-w-0 rounded-lg border border-[#4A1230]/20 bg-white px-3 py-2";
export default function CouponEditor({ initial }: { initial: Coupon[] }) {
  const [rows, setRows] = useState(initial), [message, setMessage] = useState("");
  const [pending, start] = useTransition();
  function change(index: number, patch: Partial<Coupon>) { setRows(old => old.map((row, i) => i === index ? { ...row, ...patch } : row)); }
  return <div className="grid gap-4 text-[#4A1230]"><h1 className="font-serif text-4xl">Coupons</h1>
    {rows.map((row, i) => <section key={i} className="grid gap-3 rounded-xl bg-white p-4 sm:grid-cols-2 xl:grid-cols-3">
      <label className="grid gap-1">Code<input className={field} value={row.code} onChange={e => change(i, { code: e.target.value.toUpperCase() })} /></label>
      <label className="grid gap-1">Discount type<select className={field} value={row.kind} onChange={e => change(i, { kind: e.target.value as Coupon["kind"] })}><option value="percent">Percentage</option><option value="fixed">Fixed ₹</option></select></label>
      <label className="grid gap-1">Value<input className={field} type="number" min="1" value={row.value} onChange={e => change(i, { value: Number(e.target.value) })} /></label>
      <label className="grid gap-1">Minimum order ₹<input className={field} type="number" min="0" value={row.minimum} onChange={e => change(i, { minimum: Number(e.target.value) })} /></label>
      <label className="grid gap-1">Expires<input className={field} type="date" value={row.expires} onChange={e => change(i, { expires: e.target.value })} /></label>
      <div className="flex items-center gap-4"><label className="flex gap-2"><input type="checkbox" checked={row.active} onChange={e => change(i, { active: e.target.checked })} />Active</label><button className="underline" onClick={() => setRows(old => old.filter((_, j) => i !== j))}>Remove</button></div>
    </section>)}
    <div className="flex gap-3"><button className={field} onClick={() => setRows(old => [...old, { code: "", kind: "percent", value: 10, minimum: 0, active: false, expires: "" }])}>Add coupon</button>
      <button disabled={pending} className="rounded-lg bg-[#4A1230] px-4 py-2 text-white" onClick={() => start(async () => { try { setRows(await saveCoupons(rows)); setMessage("Coupons saved."); } catch { setMessage("Check codes and discount values before saving."); } })}>Save coupons</button></div>
    <p role="status">{message}</p>
  </div>;
}
