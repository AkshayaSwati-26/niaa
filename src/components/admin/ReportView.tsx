"use client";
import type { businessReport } from "@/lib/reports";
type Report = Awaited<ReturnType<typeof businessReport>>;
const money = (n: number) => `₹${n.toLocaleString("en-IN")}`;
const panel = "rounded-2xl border border-[#4A1230]/10 bg-white p-5";
export default function ReportView({ report: r, from, to }: { report: Report; from: string; to: string }) {
  function exportCsv() {
    const rows = [["Date", "Orders", "Gross sales INR"], ...Object.entries(r.daily).map(([day, data]) => [day, data.orders, data.sales])];
    const file = new Blob([rows.map(row => row.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n")], { type: "text/csv" });
    const url = URL.createObjectURL(file), a = document.createElement("a"); a.href = url; a.download = `sales-${from}-${to}.csv`; a.click(); URL.revokeObjectURL(url);
  }
  return <div className="grid gap-5 text-[#4A1230]">
    <div><p className="text-xs uppercase tracking-widest text-[#865B28]">Business overview</p><h1 className="font-serif text-4xl">Dashboard and reports</h1></div>
    <form className={panel + " flex flex-wrap items-end gap-3"}><label className="grid gap-1 text-sm">From<input type="date" name="from" defaultValue={from} className="rounded border p-2" /></label><label className="grid gap-1 text-sm">Through<input type="date" name="to" defaultValue={to} className="rounded border p-2" /></label><button className="rounded-lg bg-[#4A1230] px-4 py-2 text-white">Apply dates</button><button type="button" className="rounded-lg border px-4 py-2" onClick={exportCsv}>Export daily CSV</button></form>
    <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{[["Completed orders", r.orderCount], ["Gross sales", money(r.gross)], ["Refunds", money(r.refunds)], ["Awaiting verification", r.awaiting]].map(([label, value]) => <div key={label} className={panel}><p className="text-sm opacity-70">{label}</p><p className="mt-2 font-serif text-3xl">{value}</p></div>)}</div>
    <div className="grid gap-5 lg:grid-cols-2"><section className={panel}><h2 className="font-serif text-2xl">Sales by channel</h2>{Object.entries(r.channels).map(([channel, total]) => <p key={channel} className="flex justify-between border-b py-2"><span>{channel}</span>{money(total)}</p>)}{!Object.keys(r.channels).length && <p className="mt-3">No sales in this period.</p>}</section>
    <section className={panel}><h2 className="font-serif text-2xl">Payments by method</h2>{r.payments.map(p => <p key={p.method} className="flex justify-between border-b py-2"><span>{p.method}</span>{money(p._sum.amount || 0)}</p>)}{!r.payments.length && <p className="mt-3">No verified payments.</p>}</section></div>
    <section className={panel}><h2 className="font-serif text-2xl">Top products</h2><div className="overflow-x-auto"><table className="w-full text-left text-sm"><thead><tr><th className="py-2">Product</th><th>Units</th><th>Sales</th></tr></thead><tbody>{r.products.map(([name, data]) => <tr key={name} className="border-t"><td className="py-2">{name}</td><td>{data.qty}</td><td>{money(data.sales)}</td></tr>)}</tbody></table></div></section>
    <section className={panel}><h2 className="font-serif text-2xl">Low stock</h2>{r.lowStock.map(v => <p key={v.id} className="border-b py-2 text-sm">{v.title} · {v.sku} · {v.stock} left</p>)}{!r.lowStock.length && <p className="mt-3">No low stock items.</p>}</section>
    <section className={panel}><h2 className="font-serif text-2xl">Recent orders</h2>{r.recent.map(o => <p key={o.id} className="flex flex-wrap justify-between gap-2 border-b py-2 text-sm"><span>{o.number} · {o.channel}</span><span>{o.status} · {money(o.total)}</span></p>)}</section>
  </div>;
}
